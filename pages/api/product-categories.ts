// pages/api/product-categories.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    if (req.method === "GET") {
      // دریافت دسته‌بندی‌ها
      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            query {
              productCategories {
                id
                title
                slug
                description
                imageUrl
                galleryUrls
                createdAt
              }
            }
          `,
        }),
      });
      const data = await response.json();
      if (data.errors) return res.status(500).json({ error: data.errors[0].message });
      res.status(200).json(data.data.productCategories || []);
    } 
    
    else if (req.method === "DELETE") {
      // حذف دسته‌بندی
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: "id is required" });

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            mutation DeleteProductCategory($id: ID!) {
              deleteProductCategory(where: { id: $id }) {
                id
              }
            }
          `,
          variables: { id },
        }),
      });
      const data = await response.json();
      if (data.errors) return res.status(500).json({ error: data.errors[0].message });
      res.status(200).json({ deletedId: data.data.deleteProductCategory.id });
    } 
    
    else {
      res.setHeader("Allow", ["GET", "DELETE"]);
      res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: err.message || "Internal Server Error" });
  }
}
