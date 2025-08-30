import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { query } = req.query;

  if (!query || typeof query !== "string" || query.length < 2) {
    return res.status(400).json({ tags: [] });
  }

  const gqlQuery = `
    query SearchTags($search: String!) {
      tags(where: { name: { contains: $search } }) {
        id
        name
      }
    }
  `;

  try {
    const response = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: gqlQuery, variables: { search: query } }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`GraphQL fetch failed: ${text}`);
    }

    const result = await response.json();

    if (result.errors) {
      console.error("GraphQL errors:", result.errors);
      return res.status(500).json({ error: "GraphQL query failed", details: result.errors });
    }

    return res.status(200).json({ tags: result.data?.tags || [] });
  } catch (err) {
    console.error("API Error:", err);
    return res.status(500).json({ error: "Server error", details: err instanceof Error ? err.message : err });
  }
}
