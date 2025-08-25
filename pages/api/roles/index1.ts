// pages/api/roles/index.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';


export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    if (req.method === "GET") {
      // دریافت لیست نقش‌ها
      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            query {
              roles {
                id
                name
                imageUrl
              }
            }
          `,
        }),
      });
      const data = await response.json();
      if (data.errors) return res.status(400).json({ errors: data.errors });
      return res.status(200).json(data.data.roles);
    }

    if (req.method === "POST") {
      // ایجاد نقش جدید
      const { name } = req.body;
      if (!name) return res.status(400).json({ error: "Name is required" });

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            mutation CreateRole($name: String!) {
              createRole(data: { name: $name }) {
                id
                name
                imageUrl
              }
            }
          `,
          variables: { name },
        }),
      });
      const data = await response.json();
      if (data.errors) return res.status(400).json({ errors: data.errors });
      return res.status(201).json(data.data.createRole);
    }

    if (req.method === "DELETE") {
      // حذف نقش
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: "ID is required" });

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            mutation DeleteRole($id: ID!) {
              deleteRole(where: { id: $id }) {
                id
                name
              }
            }
          `,
          variables: { id },
        }),
      });

      const data = await response.json();
      if (data.errors) return res.status(400).json({ errors: data.errors });
      return res.status(200).json(data.data.deleteRole);
    }

    // متد نامعتبر
    res.setHeader("Allow", ["GET", "POST", "DELETE"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  } catch (error) {
    return res.status(500).json({ error: "Something went wrong", details: error });
  }
}
