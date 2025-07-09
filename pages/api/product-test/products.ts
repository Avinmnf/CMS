import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}
const graphqlUrl = GRAPHQL_URL;

type VariantInput = {
  attributeValueIds: string[];
  price: number;
  stock: number;
};

type ProductInput = {
  title: string;
  slug?: string;
  description?: string;
  status: 'draft' | 'published' | 'scheduled';
  categoryId: string;
  variants: VariantInput[];
  initialStocks: number[];
  content: string;
  imageUrl?: string;
  galleryUrls?: string[];
  publishDate?: string | null;

};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'POST') {
    // ... your existing POST handler (create product) unchanged
    const body: { data: ProductInput } = req.body;

    if (!body?.data) {
      return res.status(400).json({ error: 'Missing data in request body' });
    }

    const { title, slug, description, status, categoryId, variants, initialStocks, content, imageUrl, galleryUrls, publishDate } = body.data;

    if (!title || !categoryId || !Array.isArray(variants) || variants.length === 0) {
      return res.status(400).json({ error: 'Missing required fields or empty variants' });
    }

    try {
      // Create product
      const createProductQuery = `
        mutation CreateProduct($data: ProductCreateInput!) {
          createProduct(data: $data) {
            id
            title
          }
        }
      `;

      const productVariables = {
        data: {
          title,
          slug: slug || title.toLowerCase().replace(/\s+/g, '-'),
          description: description || '',
          status,
          category: { connect: { id: categoryId } },
          content,
          imageUrl,
          galleryUrls,
          publishDate: publishDate ? new Date(publishDate).toISOString() : null,

        },
      };

      const productResponse = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: createProductQuery, variables: productVariables }),
      });

      const productJson = await productResponse.json();

      if (productJson.errors) {
        return res.status(400).json({ error: productJson.errors[0].message });
      }

      const productId = productJson.data.createProduct.id;

      // Create variants, prices, stocks
      for (let i = 0; i < variants.length; i++) {
        const variant = variants[i];
        const stockQty = initialStocks?.[i] ?? 0;

        const createVariantQuery = `
          mutation CreateVariant($data: VariantCreateInput!) {
            createVariant(data: $data) {
              id
            }
          }
        `;

        const variantVariables = {
          data: {
            product: { connect: { id: productId } },
            attributeValues: { connect: variant.attributeValueIds.map(id => ({ id })) },
          },
        };

        const variantResponse = await fetch(graphqlUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: createVariantQuery, variables: variantVariables }),
        });

        const variantJson = await variantResponse.json();
        if (variantJson.errors) {
          return res.status(400).json({ error: variantJson.errors[0].message });
        }

        const variantId = variantJson.data.createVariant.id;

        // Create price
        const createPriceQuery = `
          mutation CreatePrice($data: PriceCreateInput!) {
            createPrice(data: $data) {
              id
            }
          }
        `;

        const priceVariables = {
          data: {
            variant: { connect: { id: variantId } },
            amount: variant.price,
            currency: 'IRR',
            priceType: 'regular',
          },
        };

        const priceResponse = await fetch(graphqlUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: createPriceQuery, variables: priceVariables }),
        });

        const priceJson = await priceResponse.json();
        if (priceJson.errors) {
          return res.status(400).json({ error: priceJson.errors[0].message });
        }

        // Create stock transaction if stockQty > 0
        if (stockQty > 0) {
          const createStockTransactionQuery = `
            mutation CreateStockTransaction($data: StockTransactionCreateInput!) {
              createStockTransaction(data: $data) {
                id
              }
            }
          `;

          const stockVariables = {
            data: {
              variant: { connect: { id: variantId } },
              quantity: stockQty,
              type: 'adjustment',
            },
          };

          const stockResponse = await fetch(graphqlUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: createStockTransactionQuery, variables: stockVariables }),
          });

          const stockJson = await stockResponse.json();
          if (stockJson.errors) {
            return res.status(400).json({ error: stockJson.errors[0].message });
          }
        }
      }

      return res.status(201).json({ success: true, message: 'Product and variants created successfully' });

    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown server error';
      return res.status(500).json({ error: message });
    }
  } else if (req.method === 'GET') {
    try {
      const query = `
  query {
  products {
    id
    title
    slug
    description
    status
    content
    imageUrl
    galleryUrls
    createdAt          # <--- add this
    category {
      id
      title
    }
    variants {
      id
      createdAt        # <--- add this
      attributeValues {
        id
        value
        attribute {
          id
          name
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

      // Calculate stock and extract price for each variant
      const productsWithStockAndPrice = json.data.products.map((product: any) => ({
        ...product,
        variants: product.variants.map((variant: any) => {
          const stock = variant.stockTransactions.reduce((sum: number, tx: any) => sum + tx.quantity, 0);
          // Pick the max price (assuming no sale price present)
          const regularPrices = variant.prices.filter((p: any) => p.priceType === 'regular');
          const price = regularPrices.length
            ? Math.max(...regularPrices.map((p: any) => p.amount))
            : 0;
          return { ...variant, stock, price };
        }),
      }));


      return res.status(200).json({ products: productsWithStockAndPrice });

    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown server error';
      return res.status(500).json({ error: message });
    }
  }
  else if (req.method === 'DELETE') {
    // Delete product by ID from query parameter: /api/product-test/products?id=PRODUCT_ID
    const productId = req.query.id;
    if (!productId || typeof productId !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid product id' });
    }

    try {
      const deleteProductQuery = `
        mutation DeleteProduct($id: ID!) {
          deleteProduct(where: { id: $id }) {
            id
          }
        }
      `;

      const variables = { id: productId };

      const response = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: deleteProductQuery, variables }),
      });

      const json = await response.json();

      if (json.errors) {
        return res.status(500).json({ error: json.errors[0].message });
      }

      return res.status(200).json({ success: true, message: `Product ${productId} deleted` });

    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown server error';
      return res.status(500).json({ error: message });
    }
  } else {
    return res.status(405).json({ error: 'Method not allowed' });
  }
}
