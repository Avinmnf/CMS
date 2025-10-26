// pages/api/reactions/settings/[id].ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  if (!id) return res.status(400).json({ error: "id is required" });

  if (req.method === "DELETE") {
    const mutation = `
      mutation DeleteReactionSetting($id: ID!) {
        deleteReactionSetting(where: { id: $id }) { id }
      }
    `;
    const response = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: mutation, variables: { id } }),
    });
    const data = await response.json();
    return res.status(200).json({ success: true, deletedId: data.data.deleteReactionSetting.id });
  }

  res.setHeader("Allow", ["DELETE"]);
  return res.status(405).end(`Method ${req.method} Not Allowed`);
}
