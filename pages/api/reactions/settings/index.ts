// pages/api/reactions/settings/index.ts

import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!GRAPHQL_URL) return res.status(500).json({ error: "GRAPHQL_URL not defined" });

  try {
    // -----------------------
    // GET: fetch all reaction settings
    // -----------------------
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

    // -----------------------
    // POST: create new reaction setting
    // -----------------------
    if (req.method === "POST") {
      const { module, reactionTypeIds } = req.body;

      if (!module || !reactionTypeIds || !Array.isArray(reactionTypeIds) || reactionTypeIds.length === 0) {
        return res.status(400).json({ error: "module and reactionTypeIds (non-empty array) are required" });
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
        body: JSON.stringify({ query: mutation, variables: { module, connect: connectArray } }),
      });
      const mutationJson = await mutationRes.json();
      return res.status(200).json(mutationJson.data.createReactionSetting);
    }

    // -----------------------
    // PUT: update existing reaction setting
    // -----------------------
    if (req.method === "PUT") {
      const { id, reactionTypeIds } = req.body;

      if (!id || !reactionTypeIds || !Array.isArray(reactionTypeIds) || reactionTypeIds.length === 0) {
        return res.status(400).json({ error: "id and reactionTypeIds (non-empty array) are required" });
      }

      const connectArray = reactionTypeIds.map((id: string) => ({ id }));

      const mutation = `
        mutation UpdateReactionSetting($id: ID!, $connect: [ReactionTypeWhereUniqueInput!]!) {
          updateReactionSetting(
            where: { id: $id }
            data: { reactionTypes: { set: $connect } }  # 'set' replaces all existing connections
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
        body: JSON.stringify({ query: mutation, variables: { id, connect: connectArray } }),
      });
      const mutationJson = await mutationRes.json();
      return res.status(200).json(mutationJson.data.updateReactionSetting);
    }

    // -----------------------
    // DELETE: delete reaction setting
    // -----------------------
    if (req.method === "DELETE") {
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: "id is required to delete a setting" });

      const mutation = `
        mutation DeleteReactionSetting($id: ID!) {
          deleteReactionSetting(where: { id: $id }) {
            id
          }
        }
      `;
      const mutationRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables: { id } }),
      });
      const mutationJson = await mutationRes.json();
      return res.status(200).json({ success: true, deletedId: mutationJson.data.deleteReactionSetting.id });
    }

    res.setHeader("Allow", ["GET", "POST", "PUT", "DELETE"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  } catch (err: any) {
    console.error("API Error:", err);
    return res.status(500).json({ error: err.message || "Server error" });
  }
}
