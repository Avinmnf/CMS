// pages/api/product-test/products.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

// ===== Types =====
type GraphQLResponse<T> = {
  data?: T;
  errors?: { message: string }[];
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    try {
      const query = `
        query GetProducts {
          products {
            id
            title
            slug
            imageUrl
            galleryUrls
            createdAt
            status
            category {
              id
              title
              attributes {
                id
                name
                values {
                  id
                  value
                }
              }
            }
            variants {
              id
              attributeValues {
                id
                value
                attribute {
                  id
                  name
                }
              }
              prices {
                id
                amount
                priceType
                currency
                createdAt
              }
              stockTransactions {
                quantity
                type
                date
              }
            }
          }
        }
      `;

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      const result: GraphQLResponse<{ products: any[] }> = await response.json();

      if (result.errors) {
        return res
          .status(500)
          .json({ error: "GraphQL error", details: result.errors });
      }

      return res.status(200).json({ products: result.data?.products || [] });
    } catch (error) {
      console.error("❌ Error fetching products:", error);
      return res.status(500).json({ error: "خطا در گرفتن محصولات" });
    }
  }

  // روش DELETE برای حذف محصول
  if (req.method === "DELETE") {
    try {
      const { id } = req.query;
      if (!id) return res.status(400).json({ error: "شناسه محصول الزامی است" });

      const mutation = `
        mutation DeleteProduct($id: ID!) {
          deleteProduct(where: { id: $id }) {
            id
          }
        }
      `;

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables: { id } }),
      });

      const result: GraphQLResponse<{ deleteProduct: { id: string } }> =
        await response.json();

      if (result.errors) {
        return res
          .status(500)
          .json({ error: "GraphQL error", details: result.errors });
      }

      return res.status(200).json({ success: true, deletedId: result.data?.deleteProduct?.id });
    } catch (error) {
      console.error("❌ Error deleting product:", error);
      return res.status(500).json({ error: "خطا در حذف محصول" });
    }
  }

  return res.status(405).json({ error: "متد پشتیبانی نمی‌شود" });
}
