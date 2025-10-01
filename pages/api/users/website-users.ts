// pages/api/users/clients.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_CMS_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    switch (req.method) {
      // دریافت فقط کاربران client و vipclient
      case "GET": {
        const response = await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: `
              query GetClientUsers {
                users(
                  where: {
                    OR: [
                      { role: { name: { equals: "client" } } }
                      { role: { name: { equals: "vipclient" } } }
                    ]
                  }
                ) {
                  id
                  name
                  email
                  gender
                  address
                  birthDate
                  phone
                  imageUrl
                  createdAt
                  role { id name }
                }
              }
            `,
          }),
        });

        const text = await response.text();
        const data = JSON.parse(text);

        if (data.errors) return res.status(400).json({ errors: data.errors });

        return res.status(200).json({ users: data.data.users });
      }

      default:
        res.setHeader("Allow", ["GET"]);
        return res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (err: any) {
    console.error("Error in /api/users/clients:", err);
    return res
      .status(500)
      .json({ error: "خطا در پردازش درخواست", details: err.message });
  }
}
