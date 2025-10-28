// pages/api/reactions/settings/index.ts - UPDATED
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!GRAPHQL_URL) return res.status(500).json({ error: "GRAPHQL_URL not defined" });

  try {
    // GET: fetch all reaction settings
    if (req.method === "GET") {
      const query = `
        query {
          reactionSettings {
            id
            module
            reactionTypes {
              id
              name
              type
              svg
              maxStars
            }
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
      if (!json.data) throw new Error("No data returned from GraphQL GET");

      return res.status(200).json(json.data.reactionSettings || []);
    }

    // POST: create new reaction setting
    if (req.method === "POST") {
      const { module, reactionTypeIds } = req.body;

      if (!module || !reactionTypeIds || !Array.isArray(reactionTypeIds)) {
        return res.status(400).json({ error: "module and reactionTypeIds array are required" });
      }

      const connectArray = reactionTypeIds.map((id: string) => ({ id }));

      const mutation = `
        mutation CreateReactionSetting($module: String!, $connect: [ReactionTypeWhereUniqueInput!]!) {
          createReactionSetting(
            data: { module: $module, reactionTypes: { connect: $connect } }
          ) {
            id
            module
            reactionTypes {
              id
              name
              type
              svg
              maxStars
            }
          }
        }
      `;
      
      const mutationRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          query: mutation, 
          variables: { module, connect: connectArray } 
        }),
      });
      
      const mutationJson = await mutationRes.json();
      
      if (mutationJson.errors) {
        console.error("GraphQL Error:", mutationJson.errors);
        return res.status(500).json({ error: mutationJson.errors[0].message });
      }

      return res.status(200).json(mutationJson.data.createReactionSetting);
    }

    res.setHeader("Allow", ["GET", "POST"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  } catch (err: any) {
    console.error("API Error:", err);
    return res.status(500).json({ error: err.message || "Server error" });
  }
}