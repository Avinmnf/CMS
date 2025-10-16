import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    const query = `
      query {
        reactionSettings {
          id
          module
          reactionType {
            id
            name
            type
            svg
            maxStars
          }
        }
      }
    `;
    try {
      const response = await fetch(process.env.NEXT_PUBLIC_GRAPHQL_URL!, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const json = await response.json();
      if (!json.data || !Array.isArray(json.data.reactionSettings)) {
        console.error("Invalid GET response from GraphQL:", json);
        return res.status(500).json({ error: "Invalid response from GraphQL" });
      }
      res.status(200).json(json.data.reactionSettings);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch reaction settings" });
    }
  } else if (req.method === "POST") {
    const { module, reactionTypeId } = req.body;

    if (!module || !reactionTypeId) {
      return res.status(400).json({ error: "module and reactionTypeId are required" });
    }

    try {
      // 1. Check if a setting already exists for this module
      const checkQuery = `
        query($module: String!) {
          reactionSettings(where: { module: { equals: $module } }) {
            id
          }
        }
      `;
      const checkRes = await fetch(process.env.NEXT_PUBLIC_GRAPHQL_URL!, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: checkQuery, variables: { module } }),
      });
      const checkJson = await checkRes.json();

      if (!checkJson.data || !Array.isArray(checkJson.data.reactionSettings)) {
        console.error("Invalid response from GraphQL:", checkJson);
        return res.status(500).json({ error: "Invalid response from GraphQL" });
      }

      let mutation: string;
      let variables: any;

      if (checkJson.data.reactionSettings.length > 0) {
        // Update existing
        const id = checkJson.data.reactionSettings[0].id;
        mutation = `
          mutation($id: ID!, $reactionTypeId: ID!) {
            updateReactionSetting(
              where: { id: $id },
              data: { reactionType: { connect: { id: $reactionTypeId } } }
            ) {
              id
              module
              reactionType { id name type svg maxStars }
            }
          }
        `;
        variables = { id, reactionTypeId };
      } else {
        // Create new
        mutation = `
          mutation($module: String!, $reactionTypeId: ID!) {
            createReactionSetting(
              data: { module: $module, reactionType: { connect: { id: $reactionTypeId } } }
            ) {
              id
              module
              reactionType { id name type svg maxStars }
            }
          }
        `;
        variables = { module, reactionTypeId };
      }

      const response = await fetch(process.env.NEXT_PUBLIC_GRAPHQL_URL!, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables }),
      });
      const json = await response.json();

      if (!json.data) {
        console.error("GraphQL mutation failed:", json);
        return res.status(500).json({ error: "Failed to save reaction setting" });
      }

      const data = json.data.updateReactionSetting || json.data.createReactionSetting;
      res.status(200).json(data);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to save reaction setting" });
    }
  } else {
    res.setHeader("Allow", ["GET", "POST"]);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}
