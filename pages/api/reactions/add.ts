// /pages/api/reactions/add.ts
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  const { postId, userId, reactionTypeId, value } = req.body;

  if (!postId || !userId || !reactionTypeId) {
    return res.status(400).json({ error: "postId, userId, and reactionTypeId are required" });
  }

  const mutation = `
    mutation($postId: ID!, $userId: ID!, $reactionTypeId: ID!, $value: Int) {
      createReaction(data: {
        post: { connect: { id: $postId } }
        user: { connect: { id: $userId } }
        reactionType: { connect: { id: $reactionTypeId } }
        value: $value
      }) {
        id
        value
        reactionType { id, name }
        user { id, name }
      }
    }
  `;

  try {
    const response = await fetch(process.env.NEXT_PUBLIC_GRAPHQL_URL!, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: mutation, variables: { postId, userId, reactionTypeId, value } }),
    });
    const json = await response.json();
    res.status(200).json(json.data.createReaction);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to add reaction" });
  }
}
