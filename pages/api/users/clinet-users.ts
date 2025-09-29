import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_CMS_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    if (req.method !== "GET") {
      res.setHeader("Allow", ["GET"]);
      return res.status(405).end(`Method ${req.method} Not Allowed`);
    }

    const response = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `
          query {
            users(where: { role: { name: "client" } }) {
              id
              name
              email
              gender
              address
              birthDate
              imageUrl
              role { id name }
              createdAt
            }
          }
        `,
      }),
    });

    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch (err) {
      console.error("Invalid JSON from GraphQL:", text);
      return res.status(500).json({ error: "Invalid JSON from server", raw: text });
    }

    if (data.errors) return res.status(400).json({ errors: data.errors });
    return res.status(200).json(data.data.users);
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: "خطا در پردازش درخواست", details: err.message });
  }
}
