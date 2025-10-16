// /pages/api/reactions/types/index.ts
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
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

    try {
      const response = await fetch(process.env.NEXT_PUBLIC_GRAPHQL_URL!, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const json = await response.json();
      res.status(200).json(json.data.reactionTypes);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch reaction types" });
    }
  } else if (req.method === "POST") {
    const { name, type, svg, maxStars } = req.body;

    const mutation = `
      mutation($name: String!, $type: String!, $svg: String, $maxStars: Int) {
        createReactionType(data: {
          name: $name
          type: $type
          svg: $svg
          maxStars: $maxStars
        }) {
          id
          name
          type
          svg
          maxStars
        }
      }
    `;

    try {
      const response = await fetch(process.env.NEXT_PUBLIC_GRAPHQL_URL!, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables: { name, type, svg, maxStars } }),
      });
      const json = await response.json();
      console.log(json)
      res.status(200).json(json.data.createReactionType);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create reaction type" });
    }
  } else {
    res.setHeader("Allow", ["GET", "POST"]);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}
