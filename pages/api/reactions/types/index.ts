// pages/api/reactions/types/index.ts

import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!GRAPHQL_URL) return res.status(500).json({ error: "GRAPHQL_URL not defined" });

  try {
    // -----------------------
    // GET: fetch all reaction types
    // -----------------------
    if (req.method === "GET") {
      const query = `
        query {
          reactionTypes {
            id
            name
            type
            svg
            maxStars
          }
        }
      `;

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      if (!response.ok) throw new Error(`GraphQL GET failed: ${response.status}`);

      const json = await response.json();
      if (!json.data || !Array.isArray(json.data.reactionTypes)) {
        throw new Error("Invalid response from GraphQL");
      }

      res.status(200).json(json.data.reactionTypes);
      return;
    }

    // -----------------------
    // POST: create a new reaction type
    // -----------------------
    if (req.method === "POST") {
      const { name, type, svg, maxStars } = req.body;

      if (!name || !type) {
        return res.status(400).json({ error: "name and type are required" });
      }

      const mutation = `
        mutation($name: String!, $type: String!, $svg: String, $maxStars: Int) {
          createReactionType(
            data: {
              name: $name
              type: $type
              svg: $svg
              maxStars: $maxStars
            }
          ) {
            id
            name
            type
            svg
            maxStars
          }
        }
      `;

      const variables: any = { name, type };
      if (svg) variables.svg = svg;
      if (maxStars !== undefined) variables.maxStars = maxStars;

      const mutationRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables }),
      });

      if (!mutationRes.ok) throw new Error(`GraphQL POST failed: ${mutationRes.status}`);

      const json = await mutationRes.json();
      if (!json.data || !json.data.createReactionType) {
        throw new Error("Failed to create ReactionType");
      }

      res.status(200).json(json.data.createReactionType);
      return;
    }

    // Method not allowed
    res.setHeader("Allow", ["GET", "POST"]);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  } catch (err: any) {
    console.error("API Error:", err);
    res.status(500).json({ error: err.message || "Server error" });
  }
}
