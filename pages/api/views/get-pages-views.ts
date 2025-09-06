// /pages/api/get-pages-views.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

    const gqlQuery = `
      query GetAllPageViews {
        pageViews(orderBy: { viewedAt: desc }) {
          id
          url
          title
          viewedAt
        }
      }
    `;

    const response = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Only include auth header if required by Keystone
      },
      body: JSON.stringify({ query: gqlQuery }),
    });

    const data = await response.json();

    if (data.errors) return res.status(400).json({ error: data.errors });
    if (!data.data || !data.data.pageViews) return res.status(500).json({ error: "No pageViews returned" });

    return res.status(200).json(data.data.pageViews);
  } catch (err) {
    console.error("Get Page Views API Error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
