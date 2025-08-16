// pages/api/product-test/update-variant.ts
import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
const graphqlUrl: string = GRAPHQL_URL;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { variantId, price, deltaStock } = req.body;

  if (!variantId || typeof price !== 'number' || typeof deltaStock !== 'number') {
    return res.status(400).json({ error: 'Missing or invalid variantId, price or deltaStock' });
  }

  try {
    // Fetch latest price record for this variant (regular price)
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

    if (!priceRecord) {
      return res.status(404).json({ error: 'No existing price record found to update' });
    }

    // Update price if changed
    if (priceRecord.amount !== price) {
      const updatePriceMutation = `
        mutation UpdatePrice($id: ID!, $data: PriceUpdateInput!) {
          updatePrice(where: { id: $id }, data: $data) {
            id
          }
        }
      `;

      const updatePriceRes = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: updatePriceMutation,
          variables: {
            id: priceRecord.id,
            data: {
              amount: price,
            },
          },
        }),
      });

      const updatePriceJson = await updatePriceRes.json();
      if (updatePriceJson.errors) {
        return res.status(500).json({ error: updatePriceJson.errors[0].message });
      }
    }

    // Create new stock transaction with deltaStock (can be positive or negative)
    if (deltaStock !== 0) {
      const createStockTransactionMutation = `
        mutation CreateStockTransaction($data: StockTransactionCreateInput!) {
          createStockTransaction(data: $data) {
            id
          }
        }
      `;

      const createStockRes = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: createStockTransactionMutation,
          variables: {
            data: {
              variant: { connect: { id: variantId } },
              quantity: deltaStock,
              note: `Stock changed by ${deltaStock}`,
              type: "adjustment"
            },
          },
        }),
      });

      const createStockJson = await createStockRes.json();
      if (createStockJson.errors) {
        return res.status(500).json({ error: createStockJson.errors[0].message });
      }
    }

    return res.status(200).json({ success: true, message: 'Variant updated successfully.' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
}
