// pages/api/forms.ts
import type { NextApiRequest, NextApiResponse } from "next";

const endpoint =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.cookies["cms_token"];

  try {
    if (req.method === "GET") {
      const query = `
        query {
          forms(orderBy: { id: desc }) {
            id
            title
            description
            createdAt
            items {
              id
              label
              type
              content
            }
          }
        }
      `;

      const gqlRes = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ query }),
      });

      const result = await gqlRes.json();

      if (result.errors) {
        console.error("GraphQL errors:", result.errors);
        return res.status(500).json({ success: false, error: result.errors });
      }

      return res.status(200).json({ success: true, data: result.data.forms });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("Server error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
