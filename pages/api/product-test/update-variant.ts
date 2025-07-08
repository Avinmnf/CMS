// pages/api/product-test/update-variant.ts
import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}
const graphqlUrl: string = GRAPHQL_URL;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { variantId, price, stock } = req.body;

  if (!variantId || typeof price !== 'number' || typeof stock !== 'number') {
    return res.status(400).json({ error: 'Missing or invalid variantId, price or stock' });
  }

  try {
    // Fetch latest regular price and latest stock quantity
    const fetchQuery = `
      query GetVariantData($variantId: ID!) {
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
        variant(where: { id: $variantId }) {
          stockTransactions(orderBy: { date: desc }, take: 1) {
            quantity
          }
        }
      }
    `;

    const fetchRes = await fetch(graphqlUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
    const latestStock = fetchJson.data.variant?.stockTransactions?.[0]?.quantity ?? 0;

    // Create new price record if price changed or if no previous price
    if (!priceRecord || priceRecord.amount !== price) {
      const createPriceMutation = `
        mutation CreatePrice($data: PriceCreateInput!) {
          createPrice(data: $data) {
            id
            amount
          }
        }
      `;

      const createPriceRes = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: createPriceMutation,
          variables: {
            data: {
              variant: { connect: { id: variantId } },
              amount: price,
              priceType: 'regular',
              currency: 'IRR',
              // optionally add createdAt or note fields if your schema supports them
            },
          },
        }),
      });

      const createPriceJson = await createPriceRes.json();
      if (createPriceJson.errors) {
        return res.status(500).json({ error: createPriceJson.errors[0].message });
      }
    }

    // Create stock transaction only if changed
    if (stock !== latestStock) {
      const createStockTransactionMutation = `
        mutation CreateStockTransaction($data: StockTransactionCreateInput!) {
          createStockTransaction(data: $data) {
            id
          }
        }
      `;

      const stockTransactionVariables = {
        data: {
          variant: { connect: { id: variantId } },
          quantity: stock,
          type: 'adjustment',
          note: `Stock updated from ${latestStock} to ${stock}`,
        },
      };

      const createStockRes = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: createStockTransactionMutation,
          variables: stockTransactionVariables,
        }),
      });

      const createStockJson = await createStockRes.json();
      if (createStockJson.errors) {
        return res.status(500).json({ error: createStockJson.errors[0].message });
      }
    }

    return res.status(200).json({ success: true, message: 'Variant updated successfully with price history.' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
}
