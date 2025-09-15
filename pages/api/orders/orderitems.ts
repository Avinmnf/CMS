import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    if (req.method !== "GET") {
      return res.status(405).json({ error: "Method not allowed" });
    }

    const gqlQuery = `
      query GetAllOrderItems {
        orderItems {
          id
          quantity
          originalPrice
          finalPrice
          status
          adminStatus
          completionTime
          order {
            id
            customerName
            status
            totalPrice
          }
          variant {
            id
            product {
              id
              title
            }
            attributeValues {
              value
              attribute { name }
            }
          }
          inputValues {
            id
            value
            field { label }
          }
        }
      }
    `;

    const response = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: gqlQuery }),
    });

    const data = await response.json();

    if (data.errors) {
      console.error("GraphQL errors:", data.errors);
      return res.status(400).json({ error: data.errors });
    }

    return res.status(200).json({ items: data.data.orderItems });
  } catch (err) {
    console.error("OrderItems API Error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
