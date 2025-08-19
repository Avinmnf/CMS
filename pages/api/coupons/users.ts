import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_ENDPOINT = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/admin/api";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const query = `
      query {
        users {
          id
          name
          email
        }
      }
    `;
    const response = await fetch(GRAPHQL_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
    });
    const data = await response.json();
    res.status(200).json({ users: data.data.users });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch users" });
  }
}
