// pages/api/reactions/settings/[id].ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;

  if (!GRAPHQL_URL) return res.status(500).json({ error: "GRAPHQL_URL not defined" });

  try {
    // PUT: update existing reaction setting
    if (req.method === "PUT") {
      const { reactionTypeIds } = req.body;

      if (!id || !Array.isArray(reactionTypeIds)) {
        return res.status(400).json({ error: "id and reactionTypeIds array required" });
      }

      // Map IDs for connection
      const connectArray = reactionTypeIds.map((rid: string) => ({ id: rid }));

      // Create the connection string for GraphQL
      const connectStr = connectArray.map((obj) => `{ id: "${obj.id}" }`).join(", ");

      const mutation = `
        mutation {
          updateReactionSetting(
            where: { id: "${id}" }
            data: {
              reactionTypes: {
                set: [${connectStr}]
              }
            }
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
        body: JSON.stringify({ query: mutation }),
      });

      const mutationJson = await mutationRes.json();

      if (mutationJson.errors) {
        console.error("GraphQL Error:", mutationJson.errors);
        return res.status(500).json({ error: mutationJson.errors[0].message });
      }

      return res.status(200).json(mutationJson.data.updateReactionSetting);
    }

    // DELETE: delete reaction setting
    if (req.method === "DELETE") {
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
        body: JSON.stringify({ 
          query: mutation, 
          variables: { id } 
        }),
      });
      
      const mutationJson = await mutationRes.json();
      
      if (mutationJson.errors) {
        console.error("GraphQL Error:", mutationJson.errors);
        return res.status(500).json({ error: mutationJson.errors[0].message });
      }

      return res.status(200).json({ 
        success: true, 
        deletedId: mutationJson.data.deleteReactionSetting.id 
      });
    }

    res.setHeader("Allow", ["PUT", "DELETE"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  } catch (err: any) {
    console.error("API Error:", err);
    return res.status(500).json({ error: err.message || "Server error" });
  }
} 