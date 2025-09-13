import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

type GraphQLResponse<T> = {
  data?: T;
  errors?: { message: string }[];
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  if (!id || typeof id !== "string") return res.status(400).json({ error: "شناسه محصول الزامی است" });

  // ===== GET =====
  if (req.method === "GET") {
    try {
      const query = `
        query GetProduct($id: ID!) {
          product(where: { id: $id }) {
            id
            title
            slug
            description
            content
            seoTitle
            seoDescription
            imageUrl
            galleryUrls
            status
            category { id title attributes { id name values { id value } } }
            variants { 
              id
              attributeValues { id value attribute { id name } }
              prices
              stock
              discounts { id title percentage startDate endDate active }
            }
            discounts { id title percentage startDate endDate active }
          }
        }
      `;
      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { id } }),
      });
      const result: GraphQLResponse<any> = await response.json();
      if (result.errors) return res.status(500).json({ error: "GraphQL error", details: result.errors });
      return res.status(200).json({ product: result.data?.product || null });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "خطا در دریافت محصول" });
    }
  }

  // ===== PUT =====
  if (req.method === "PUT") {
    try {
      const {
        title, slug, description, content,
        seoTitle, seoDescription, status,
        categoryId, imageUrl, galleryUrls,
        variants, discounts
      } = req.body;

      const data: any = {
        title, slug, description, content,
        seoTitle, seoDescription, status,
        imageUrl, galleryUrls
      };

      if (categoryId) data.category = { connect: { id: categoryId } };
      if (discounts) data.discounts = { set: discounts.map((d: any) => ({
        id: d.id, title: d.title, percentage: d.percentage,
        startDate: d.startDate, endDate: d.endDate, active: d.active
      }))};
      if (variants) data.variants = { set: variants.map((v: any) => ({
        id: v.id,
        price: v.price,
        stock: v.stock,
        attributeValues: { connect: v.attributeValueIds.map((id: string) => ({ id })) },
        discounts: v.discounts?.map((d: any) => ({
          id: d.id, title: d.title, percentage: d.percentage,
          startDate: d.startDate, endDate: d.endDate, active: d.active
        }))
      }))};

      const mutation = `
        mutation UpdateProduct($id: ID!, $data: ProductUpdateInput!) {
          updateProduct(where: { id: $id }, data: $data) {
            id
            title
          }
        }
      `;

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables: { id, data } }),
      });
      const result: GraphQLResponse<any> = await response.json();
      if (result.errors) return res.status(500).json({ error: "GraphQL error", details: result.errors });

      return res.status(200).json({ success: true, product: result.data?.updateProduct });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "خطا در ویرایش محصول" });
    }
  }

  // ===== DELETE =====
  if (req.method === "DELETE") {
    try {
      const mutation = `
        mutation DeleteProduct($id: ID!) {
          deleteProduct(where: { id: $id }) { id }
        }
      `;
      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables: { id } }),
      });
      const result: GraphQLResponse<any> = await response.json();
      if (result.errors) return res.status(500).json({ error: "GraphQL error", details: result.errors });

      return res.status(200).json({ success: true, deletedId: result.data?.deleteProduct?.id });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "خطا در حذف محصول" });
    }
  }

  return res.status(405).json({ error: "متد پشتیبانی نمی‌شود" });
}
