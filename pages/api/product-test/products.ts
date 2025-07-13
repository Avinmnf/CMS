import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}
const graphqlUrl: string = GRAPHQL_URL;

type VariantInput = {
  id?: string;
  attributeValueIds: string[];
  price: number;
  stock: number;
};

type ProductInput = {
  id?: string;
  title: string;
  slug?: string;
  description?: string;
  seoTitle?: string;
  seoDescription?: string;
  status: 'draft' | 'published' | 'scheduled';
  categoryId: string;
  variants: VariantInput[];
  initialStocks: number[];
  content: string;
  imageUrl?: string;
  galleryUrls?: string[];
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const method = req.method;

  if (method === 'POST' || method === 'PUT') {
    const body: { data: ProductInput } = req.body;
    const data = body?.data;

    if (!data) return res.status(400).json({ error: 'Missing data in request body' });

    const {
      id,
      title,
      slug,
      description = '',
      seoTitle = '',
      seoDescription = '',
      status,
      categoryId,
      variants,
      initialStocks,
      content,
      imageUrl,
      galleryUrls,
    } = data;

    if (!title || !categoryId || !Array.isArray(variants) || variants.length === 0) {
      return res.status(400).json({ error: 'Missing required fields or empty variants' });
    }

    try {
      const productMutation =
        method === 'POST'
          ? {
              query: `
                mutation CreateProduct($data: ProductCreateInput!) {
                  createProduct(data: $data) { id title }
                }
              `,
              variables: {
                data: {
                  title,
                  slug: slug || title.toLowerCase().replace(/\s+/g, '-'),
                  description,
                  seoTitle,
                  seoDescription,
                  status,
                  category: { connect: { id: categoryId } },
                  content,
                  imageUrl,
                  galleryUrls,
                },
              },
            }
          : {
              query: `
                mutation UpdateProduct($id: ID!, $data: ProductUpdateInput!) {
                  updateProduct(where: { id: $id }, data: $data) { id title }
                }
              `,
              variables: {
                id,
                data: {
                  title,
                  slug: slug || title.toLowerCase().replace(/\s+/g, '-'),
                  description,
                  seoTitle,
                  seoDescription,
                  status,
                  category: { connect: { id: categoryId } },
                  content,
                  imageUrl,
                  galleryUrls,
                },
              },
            };

      const productRes = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productMutation),
      });
      const productJson = await productRes.json();
      if (productJson.errors) {
        return res.status(400).json({ error: productJson.errors[0].message });
      }

      const productId = method === 'POST' ? productJson.data.createProduct.id : id!;

      for (let i = 0; i < variants.length; i++) {
        const variant = variants[i];
        const stockQty = initialStocks?.[i] ?? variant.stock ?? 0;

        const shouldCreate = method === 'POST' || !variant.id;

        const variantMutation = shouldCreate
          ? {
              query: `
                mutation CreateVariant($data: VariantCreateInput!) {
                  createVariant(data: $data) { id }
                }
              `,
              variables: {
                data: {
                  product: { connect: { id: productId } },
                  attributeValues: { connect: variant.attributeValueIds.map(id => ({ id })) },
                },
              },
            }
          : {
              query: `
                mutation UpdateVariant($id: ID!, $data: VariantUpdateInput!) {
                  updateVariant(where: { id: $id }, data: $data) { id }
                }
              `,
              variables: {
                id: variant.id,
                data: {
                  attributeValues: { set: variant.attributeValueIds.map(id => ({ id })) },
                },
              },
            };

        const variantRes = await fetch(graphqlUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(variantMutation),
        });

        const variantJson = await variantRes.json();
        if (variantJson.errors) {
          return res.status(400).json({ error: variantJson.errors[0].message });
        }

        const variantId = shouldCreate ? variantJson.data.createVariant.id : variant.id!;

        // Price
        const priceMutation = {
          query: `
            mutation CreatePrice($data: PriceCreateInput!) {
              createPrice(data: $data) { id }
            }
          `,
          variables: {
            data: {
              variant: { connect: { id: variantId } },
              amount: variant.price,
              currency: 'IRR',
              priceType: 'regular',
            },
          },
        };

        const priceRes = await fetch(graphqlUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(priceMutation),
        });

        const priceJson = await priceRes.json();
        if (priceJson.errors) {
          return res.status(400).json({ error: priceJson.errors[0].message });
        }

        // Stock transaction
        if (stockQty > 0) {
          const stockMutation = {
            query: `
              mutation CreateStockTransaction($data: StockTransactionCreateInput!) {
                createStockTransaction(data: $data) { id }
              }
            `,
            variables: {
              data: {
                variant: { connect: { id: variantId } },
                quantity: stockQty,
                type: 'adjustment',
              },
            },
          };

          const stockRes = await fetch(graphqlUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(stockMutation),
          });

          const stockJson = await stockRes.json();
          if (stockJson.errors) {
            return res.status(400).json({ error: stockJson.errors[0].message });
          }
        }
      }

      return res.status(method === 'POST' ? 201 : 200).json({
        success: true,
        message: `Product and variants ${method === 'POST' ? 'created' : 'updated'} successfully`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      return res.status(500).json({ error: msg });
    }
  }

  // === GET ===
  else if (method === 'GET') {
    try {
      const query = `
        query {
          products {
            id
            title
            slug
            description
            seoTitle
            seoDescription
            status
            content
            imageUrl
            galleryUrls
            createdAt
            category {
              id title
            }
            variants {
              id
              attributeValues {
                id
                value
                attribute {
                  id name
                }
              }
              prices {
                amount
                priceType
                createdAt
              }
              stockTransactions {
                quantity
                date
                type
              }
            }
          }
        }
      `;

      const response = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });

      const json = await response.json();
      if (json.errors) {
        return res.status(500).json({ error: json.errors[0].message });
      }

      const products = json.data.products.map((product: any) => ({
        ...product,
        variants: product.variants.map((variant: any) => {
          const stock = variant.stockTransactions.reduce(
            (sum: number, tx: any) => sum + tx.quantity,
            0
          );
          const price =
            variant.prices
              .filter((p: any) => p.priceType === 'regular')
              .sort((a: any, b: any) => b.createdAt.localeCompare(a.createdAt))[0]?.amount || 0;
          return { ...variant, stock, price };
        }),
      }));

      return res.status(200).json({ products });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      return res.status(500).json({ error: msg });
    }
  }

  // === DELETE ===
  else if (method === 'DELETE') {
    const productId = req.query.id;
    if (!productId || typeof productId !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid product id' });
    }

    try {
      const deleteQuery = `
        mutation DeleteProduct($id: ID!) {
          deleteProduct(where: { id: $id }) { id }
        }
      `;

      const response = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: deleteQuery, variables: { id: productId } }),
      });

      const json = await response.json();
      if (json.errors) {
        return res.status(500).json({ error: json.errors[0].message });
      }

      return res
        .status(200)
        .json({ success: true, message: `Product ${productId} deleted` });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      return res.status(500).json({ error: msg });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
