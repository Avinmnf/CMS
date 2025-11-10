import type { NextApiRequest, NextApiResponse } from "next";
import jwt from "jsonwebtoken";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";
const AUTH_SECRET = process.env.AUTH_SECRET || "this-is-a-secure-secret";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { variantId, price, deltaStock, userId } = req.body;

  if (!variantId || typeof price !== "number" || typeof deltaStock !== "number") {
    return res.status(400).json({
      error: "Missing or invalid variantId, price, or deltaStock",
    });
  }

  // ✅ Extract JWT from Authorization header
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: "Unauthorized: no token provided" });
  }

  let token = authHeader;
  if (authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7);
  }

  let user: { id: string; name?: string; email?: string } | null = null;
  try {
    user = jwt.verify(token, AUTH_SECRET) as any;
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  try {
    // ✅ Fetch the latest price record
    const fetchQuery = `
      query GetLatestPrice($variantId: ID!) {
        prices(
          where: {
            variant: { id: { equals: $variantId } },
            priceType: { equals: "regular" }
          },
          orderBy: { createdAt: desc },
          take: 1
        ) {
          id
          amount
        }
      }
    `;

    const fetchRes = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: fetchQuery,
        variables: { variantId },
      }),
    });

    const fetchJson = await fetchRes.json();
    if (fetchJson.errors) {
      return res.status(500).json({ error: fetchJson.errors[0].message });
    }

    const priceRecord = fetchJson.data.prices[0];
    if (!priceRecord) {
      return res.status(404).json({ error: "No existing price record found to update" });
    }

    // ✅ Update price if it changed
    if (priceRecord.amount !== price) {
      const updatePriceMutation = `
        mutation UpdatePrice($id: ID!, $data: PriceUpdateInput!) {
          updatePrice(where: { id: $id }, data: $data) {
            id
          }
        }
      `;

      const updatePriceRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: updatePriceMutation,
          variables: {
            id: priceRecord.id,
            data: { amount: price },
          },
        }),
      });

      const updatePriceJson = await updatePriceRes.json();
      if (updatePriceJson.errors) {
        return res.status(500).json({ error: updatePriceJson.errors[0].message });
      }
    }

    // ✅ Create a new stock transaction if deltaStock != 0
    if (deltaStock !== 0) {
      const createStockTransactionMutation = `
        mutation CreateStockTransaction($data: StockTransactionCreateInput!) {
          createStockTransaction(data: $data) {
            id
            quantity
            type
            
            date
            user {
              id
              name
              email
            }
          }
        }
      `;

const transactionType = deltaStock > 0 ? "purchase" : "adjustment";

      const createStockRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: createStockTransactionMutation,
          variables: {
            data: {
              variant: { connect: { id: variantId } },
              quantity: deltaStock,
              type: transactionType,
              date: new Date().toISOString(),
              ...(user?.id ? { user: { connect: { id: user.id } } } : {}),
            },
          },
        }),
      });

      const createStockJson = await createStockRes.json();
      if (createStockJson.errors) {
        console.error("Stock transaction error:", createStockJson.errors);
        return res.status(500).json({ error: createStockJson.errors[0].message });
      }
    }

    // ✅ Return success
    return res.status(200).json({ 
      success: true, 
      message: "Variant updated successfully.",
      user: {
        id: user?.id,
        name: user?.name,
        email: user?.email
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Update variant error:", error);
    return res.status(500).json({ error: message });
  }
}