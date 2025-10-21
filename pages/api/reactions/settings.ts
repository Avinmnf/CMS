import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.GRAPHQL_URL || "http://localhost:3000/api/graphql";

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

      res.status(200).json(json.data.reactionSettings || []);
      return;
    }

    // -----------------------
    // POST: create or update reaction setting
    // -----------------------
    if (req.method === "POST") {
      const { module, reactionTypeId } = req.body;
      if (!module || !reactionTypeId) {
        return res.status(400).json({ error: "module and reactionTypeId are required" });
      }

      // Check if a setting exists for this module
      const checkQuery = `
        query($module: String!) {
          reactionSettings(where: { module: { equals: $module } }) {
            id
          }
        }
      `;
      const checkRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: checkQuery, variables: { module } }),
      });
      const checkJson = await checkRes.json();
      const exists = checkJson.data?.reactionSettings?.[0]?.id;

      let mutation = "";
      let variables: any = {};

      if (exists) {
        // Update existing setting (connect new ReactionType)
        mutation = `
          mutation($id: ID!, $reactionTypeId: ID!) {
            updateReactionSetting(
              where: { id: $id }
              data: { reactionTypes: { connect: { id: $reactionTypeId } } }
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
        variables = { id: exists, reactionTypeId };
      } else {
        // Create new setting
        mutation = `
          mutation($module: String!, $reactionTypeId: ID!) {
            createReactionSetting(
              data: { module: $module, reactionTypes: { connect: { id: $reactionTypeId } } }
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
        variables = { module, reactionTypeId };
      }

      const mutationRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables }),
      });

      if (!mutationRes.ok) throw new Error(`GraphQL POST failed: ${mutationRes.status}`);
      const mutationJson = await mutationRes.json();

      const data = mutationJson.data.updateReactionSetting || mutationJson.data.createReactionSetting;
      res.status(200).json(data);
      return;
    }

    res.setHeader("Allow", ["GET", "POST"]);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  } catch (err: any) {
    console.error("API Error:", err);
    res.status(500).json({ error: err.message || "Server error" });
  }
}
