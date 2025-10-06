import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const token = req.cookies["cms_token"]; // JWT from cookie
  if (!token) {
    return res.status(401).json({ message: "Authentication token missing" });
  }

  // ===== GET: لیست نقش‌ها =====
  if (req.method === "GET") {
    try {
      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: `
            query {
              roles {
                id
                name
                imageUrl
                permissions {
                  id
                  name
                }
              }
            }
          `,
        }),
      });

      const result = await response.json();
      if (result.errors) {
        return res
          .status(500)
          .json({ message: "Failed to fetch roles", errors: result.errors });
      }

      return res.status(200).json(result.data.roles);
    } catch (error) {
      return res.status(500).json({ message: "Something went wrong" });
    }
  }

  // ===== POST: ایجاد نقش =====
  if (req.method === "POST") {
    const { name, imageUrl, permissionIds, smsEventIds } = req.body;

    try {
      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: `
          mutation CreateRole(
            $name: String!,
            $imageUrl: String,
            $permissionIds: [PermissionWhereUniqueInput!],
            $smsEventIds: [SmsEventWhereUniqueInput!]
          ) {
            createRole(
              data: {
                name: $name,
                imageUrl: $imageUrl,
                permissions: { connect: $permissionIds },
                smsEventTypes: { connect: $smsEventIds }
              }
            ) {
              id
              name
              smsEventTypes { id label value }
            }
          }
        `,
          variables: {
            name,
            imageUrl,
            permissionIds: permissionIds?.map((id: string) => ({ id })) || [],
            smsEventIds: smsEventIds?.map((id: string) => ({ id })) || [],
          },
        }),
      });

      const result = await response.json();
      if (result.errors) throw result.errors;

      return res.status(200).json(result.data.createRole);
    } catch (error) {
      return res
        .status(500)
        .json({ message: "Failed to create role", errors: error });
    }
  }

  // ===== PUT: ویرایش نقش =====
  if (req.method === "PUT") {
    const { id, name, imageUrl, permissionIds, smsEventIds } = req.body;

    try {
      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: `
          mutation UpdateRole(
            $id: ID!,
            $name: String!,
            $imageUrl: String,
            $permissionIds: [PermissionWhereUniqueInput!],
            $smsEventIds: [SmsEventWhereUniqueInput!]
          ) {
            updateRole(
              where: { id: $id }
              data: {
                name: $name,
                imageUrl: $imageUrl,
                permissions: { set: $permissionIds },
                smsEventTypes: { set: $smsEventIds }
              }
            ) {
              id
              name
              smsEventTypes { id label value }
            }
          }
        `,
          variables: {
            id,
            name,
            imageUrl,
            permissionIds: permissionIds?.map((id: string) => ({ id })) || [],
            smsEventIds: smsEventIds?.map((id: string) => ({ id })) || [],
          },
        }),
      });

      const result = await response.json();
      if (result.errors) throw result.errors;

      return res.status(200).json(result.data.updateRole);
    } catch (error) {
      return res
        .status(500)
        .json({ message: "Failed to update role", errors: error });
    }
  }

  return res.status(405).json({ message: "Method not allowed" });
}
