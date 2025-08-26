// /pages/api/roles/edit/[id].ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;

  if (!id || typeof id !== "string") {
    return res.status(400).json({ message: "Role ID is required" });
  }

  const token = req.cookies["cms_token"]; // 🔑 گرفتن JWT
  if (!token) {
    return res.status(401).json({ message: "Authentication token missing" });
  }

  try {
    // ===== GET =====
    if (req.method === "GET") {
      const graphqlQuery = {
        query: `
          query GetRole($id: ID!) {
            role(where: { id: $id }) {
              id
              name
              permissions { id name } 
              imageUrl
            }
          }
        `,
        variables: { id },
      };

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`, // ✅ اضافه شد
        },
        body: JSON.stringify(graphqlQuery),
      });

      const data = await response.json();

      if (data.errors) {
        return res.status(500).json({ message: data.errors[0].message });
      }

      return res.status(200).json(data.data.role);
    }

    // ===== PUT =====
    if (req.method === "PUT") {
      const { name, permissionIds, imageUrl } = req.body;

      if (!name || !Array.isArray(permissionIds)) {
        return res
          .status(400)
          .json({ message: "Name and permissionIds are required" });
      }

      const updateData: any = {
        name,
        permissions: {
          set: permissionIds.map((pid: string) => ({ id: pid })),
        },
      };

      if (imageUrl) {
        updateData.imageUrl = imageUrl;
      }

      const graphqlMutation = {
        query: `
          mutation UpdateRole($id: ID!, $data: RoleUpdateInput!) {
            updateRole(where: { id: $id }, data: $data) {
              id
              name
              permissions { id name }
              imageUrl
            }
          }
        `,
        variables: { id, data: updateData },
      };

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`, // ✅ اضافه شد
        },
        body: JSON.stringify(graphqlMutation),
      });

      const result = await response.json();

      if (result.errors) {
        return res.status(500).json({ message: result.errors[0].message });
      }

      return res.status(200).json(result.data.updateRole);
    }

    // ===== متد غیرمجاز =====
    res.setHeader("Allow", ["GET", "PUT"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  } catch (error: any) {
    console.error(error);
    return res
      .status(500)
      .json({ message: error.message || "Internal Server Error" });
  }
}
