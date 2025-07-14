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
    // 👇 دریافت آخرین رکورد قیمت و موجودی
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
            id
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
    const latestStockTransaction = fetchJson.data.variant?.stockTransactions?.[0];
    const latestStock = latestStockTransaction?.quantity ?? 0;

    // 👇 آپدیت قیمت در صورت تغییر
    if (!priceRecord) {
      return res.status(404).json({ error: 'No existing price record found to update' });
    }

  const finalPrice = price;


if (priceRecord.amount !== finalPrice) {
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
          amount: finalPrice,
        },
      },
    }),
  });

  const updatePriceJson = await updatePriceRes.json();
  if (updatePriceJson.errors) {
    return res.status(500).json({ error: updatePriceJson.errors[0].message });
  }
}


    // 👇 آپدیت موجودی در صورت تغییر
    if (!latestStockTransaction) {
      return res.status(404).json({ error: 'No existing stock transaction found to update' });
    }

    if (stock !== latestStock) {
      const updateStockTransactionMutation = `
        mutation UpdateStockTransaction($id: ID!, $data: StockTransactionUpdateInput!) {
          updateStockTransaction(where: { id: $id }, data: $data) {
            id
          }
        }
      `;

      const updateStockRes = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: updateStockTransactionMutation,
          variables: {
            id: latestStockTransaction.id,
            data: {
              quantity: stock,
              note: `Stock updated from ${latestStock} to ${stock}`,
            },
          },
        }),
      });

      const updateStockJson = await updateStockRes.json();
      if (updateStockJson.errors) {
        return res.status(500).json({ error: updateStockJson.errors[0].message });
      }
    }

    return res.status(200).json({ success: true, message: 'Variant updated successfully.' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
}
