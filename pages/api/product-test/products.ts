import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = 'http://localhost:3000/api/graphql'; // Adjust for production

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'POST') {
    const { title, slug, description, status, categoryId, variants, initialStocks } = req.body;

    if (!title || !categoryId || !Array.isArray(variants)) {
      return res.status(400).json({ error: 'Missing required fields or invalid variants' });
    }

    const productMutation = `
      mutation CreateProduct($data: ProductCreateInput!) {
        createProduct(data: $data) {
          id
          title
          slug
          variants {
            id
          }
        }
      }
    `;

    const variantsData = variants.map((v: any) => ({
      attributeValues: {
        connect: v.attributeValueIds.map((id: string) => ({ id })),
      },
      prices: {
        create: [
          {
            amount: Number(v.price),
            currency: 'IRR',
            priceType: 'regular',
          },
        ],
      },
    }));

    const variables = {
      data: {
        title,
        slug,
        description,
        status,
        category: { connect: { id: categoryId } },
        variants: { create: variantsData },
      },
    };

    try {
      // Step 1: Create the product and variants
      const createRes = await fetch(GRAPHQL_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: productMutation, variables }),
      });

      const createData = await createRes.json();

      if (createData.errors) {
        return res.status(400).json({ error: createData.errors[0].message });
      }

      const createdProduct = createData.data.createProduct;
      const variantIds = createdProduct.variants.map((v: any) => v.id);

      // Step 2: Create StockTransaction for each variant
      const stockMutation = `
        mutation CreateStockTransaction($data: StockTransactionCreateInput!) {
          createStockTransaction(data: $data) {
            id
          }
        }
      `;

      const stockRequests = variantIds.map((variantId: string, i: number) => {
        const quantity = Number(initialStocks?.[i] || 0);
        return fetch(GRAPHQL_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: stockMutation,
            variables: {
              data: {
                variant: { connect: { id: variantId } },
                quantity,
                type: 'adjustment',
              },
            },
          }),
        });
      });

      await Promise.all(stockRequests);

      return res.status(201).json(createdProduct);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return res.status(500).json({ error: message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
