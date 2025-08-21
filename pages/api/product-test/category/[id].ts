// /pages/api/product-test/category/[id].ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const categoryId = req.query.id as string;
  if (!categoryId) return res.status(400).json({ error: "شناسه دسته بندی الزامی است" });

  try {
    // ===== GET category =====
    if (req.method === "GET") {
      const query = `
        query {
          productCategory(where: { id: "${categoryId}" }) {
            id
            title
            slug
            seoTitle
            seoDescription
            description
            content
            imageUrl
            attributes { name values }
          }
        }
      `;

      const gqlRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await gqlRes.json();

      if (data.errors) return res.status(400).json({ error: data.errors });
      if (!data.data.productCategory) return res.status(404).json({ error: "دسته بندی پیدا نشد" });

      return res.status(200).json(data.data.productCategory);
    }

    // ===== PUT category =====
    if (req.method === "PUT") {
      const body = req.body;

      const dataInput: any = {
        title: body.title,
        slug: body.slug,
        seoTitle: body.seoTitle,
        seoDescription: body.seoDescription,
        description: body.description,
        content: body.content,
        imageUrl: body.imageUrl,
        attributes: body.attributes?.map((a: any) => ({ name: a.name, values: a.values })) || [],
      };

      const mutation = `
        mutation UpdateCategory($id: ID!, $data: ProductCategoryUpdateInput!) {
          updateProductCategory(where: { id: $id }, data: $data) {
            id
            title
            slug
            seoTitle
            seoDescription
            description
            content
            imageUrl
            attributes { name values }
          }
        }
      `;

      const gqlRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables: { id: categoryId, data: dataInput } }),
      });

      const result = await gqlRes.json();
      if (result.errors) return res.status(400).json({ error: result.errors });

      return res.status(200).json({ success: true, category: result.data.updateProductCategory });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("API Error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
