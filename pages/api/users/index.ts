// pages/api/users/index.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_CMS_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    switch (req.method) {
      case "GET": {
        const response = await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: `
              query {
                users {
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

        // Filter out users with role client or vipclient
        const filteredUsers = data.data.users.filter(
          (u: any) =>
            u.role?.name.toLowerCase() !== "client" &&
            u.role?.name.toLowerCase() !== "vipclient"
        );

        // Sort by newest first
        filteredUsers.sort(
          (a: any, b: any) => new Date(b.createdAt || "").getTime() - new Date(a.createdAt || "").getTime()
        );

        return res.status(200).json(filteredUsers);
      }

      case "DELETE": {
        const { id, ids } = req.body;

        if (!id && (!ids || !Array.isArray(ids) || ids.length === 0)) {
          return res.status(400).json({ error: "id یا ids الزامی است" });
        }

        // حذف تک کاربر
        if (id) {
          const response = await fetch(GRAPHQL_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              query: `
                mutation DeleteUser($id: ID!) {
                  deleteUser(where: { id: $id }) { id }
                }
              `,
              variables: { id },
            }),
          });
          const result = await response.json();
          if (result.errors) return res.status(400).json({ errors: result.errors });
        }

        // حذف چند کاربر
        if (ids && ids.length > 0) {
          for (const userId of ids) {
            const response = await fetch(GRAPHQL_URL, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                query: `
                  mutation DeleteUser($id: ID!) {
                    deleteUser(where: { id: $id }) { id }
                  }
                `,
                variables: { id: userId },
              }),
            });
            const result = await response.json();
            if (result.errors) return res.status(400).json({ errors: result.errors });
          }
        }

        return res.status(200).json({ success: true });
      }

      default:
        res.setHeader("Allow", ["GET", "DELETE"]);
        return res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: "خطا در پردازش درخواست", details: err.message });
  }
}
