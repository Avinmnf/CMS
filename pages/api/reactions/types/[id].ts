// /pages/api/reactions/types/[id].ts
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;

  if (req.method !== "DELETE") {
    res.setHeader("Allow", ["DELETE"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  const mutation = `
    mutation($id: ID!) {
      deleteReactionType(where: { id: $id }) {
        id
      }
    }
  `;

  try {
    const response = await fetch(process.env.NEXT_PUBLIC_GRAPHQL_URL!, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: mutation, variables: { id } }),
    });

    const json = await response.json();

    if (json.errors) {
      console.error(json.errors);
      return res.status(400).json({ error: "GraphQL error", details: json.errors });
    }

    return res.status(200).json(json.data.deleteReactionType);
  } catch (error) {
    console.error("Delete reaction type error:", error);
    res.status(500).json({ error: "Failed to delete reaction type" });
  }
}
