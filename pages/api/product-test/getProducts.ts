import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

// ===== Types =====
type GraphQLResponse<T> = {
  data?: T;
  errors?: { message: string }[];
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // ===== GET: لیست محصولات =====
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
        console.error("❌ GraphQL errors:", result.errors);
        return res.status(500).json({ error: "GraphQL error", details: result.errors });
      }

      return res.status(200).json({ products: result.data?.products || [] });
    } catch (error) {
      console.error("❌ Error fetching products:", error);
      return res.status(500).json({ error: "خطا در گرفتن محصولات" });
    }
  }

  // ===== DELETE: حذف محصول =====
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

      const result: GraphQLResponse<{ deleteProduct: { id: string } }> = await response.json();

      if (result.errors) {
        console.error("❌ GraphQL errors:", result.errors);
        return res.status(500).json({ error: "GraphQL error", details: result.errors });
      }

      return res.status(200).json({ success: true, deletedId: result.data?.deleteProduct?.id });
    } catch (error) {
      console.error("❌ Error deleting product:", error);
      return res.status(500).json({ error: "خطا در حذف محصول" });
    }
  }

  // ===== PUT: ویرایش محصول =====
  if (req.method === "PUT") {
    try {
      const { id, title, slug, imageUrl, status } = req.body;
      if (!id) return res.status(400).json({ error: "شناسه محصول الزامی است" });

      const data: any = {};
      if (title) data.title = title;
      if (slug) data.slug = slug;
      if (imageUrl) data.imageUrl = imageUrl;
      if (status) data.status = status;

      const mutation = `
        mutation UpdateProduct($id: ID!, $data: ProductUpdateInput!) {
          updateProduct(where: { id: $id }, data: $data) {
            id
            title
            slug
            imageUrl
            status
          }
        }
      `;

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables: { id, data } }),
      });

      const result: GraphQLResponse<{ updateProduct: any }> = await response.json();

      if (result.errors) {
        console.error("❌ GraphQL errors:", result.errors);
        return res.status(500).json({ error: "GraphQL error", details: result.errors });
      }

      return res.status(200).json({ success: true, product: result.data?.updateProduct });
    } catch (error) {
      console.error("❌ Error updating product:", error);
      return res.status(500).json({ error: "خطا در ویرایش محصول" });
    }
  }

  return res.status(405).json({ error: "متد پشتیبانی نمی‌ شود" });
}
