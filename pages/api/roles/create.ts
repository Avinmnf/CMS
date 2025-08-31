import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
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
  const { name, imageUrl, permissionIds } = req.body;

  if (!name || typeof name !== "string") {
    return res.status(400).json({ message: "Role name is required" });
  }

  if (name.trim().toLowerCase() === "client") {
    return res.status(403).json({ message: 'Creating the "client" role is not allowed' });
  }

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
            $permissionIds: [PermissionWhereUniqueInput!]
          ) {
            createRole(
              data: {
                name: $name
                imageUrl: $imageUrl
                permissions: { connect: $permissionIds }
              }
            ) {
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
        variables: { 
          name, 
          imageUrl, 
          permissionIds: permissionIds?.map((id: string) => ({ id })) || [] 
        },
      }),
    });

    const result = await response.json();
    if (result.errors) {
      console.error(result.errors);
      return res.status(500).json({ message: "Failed to create role", errors: result.errors });
    }

    return res.status(200).json(result.data.createRole);
  } catch (error) { 
    console.error(error);
    return res.status(500).json({ message: "Something went wrong" });
  }
}

  // ===== PUT: ویرایش نقش =====
  if (req.method === "PUT") {
    const { id, name, imageUrl, permissionIds } = req.body;

    if (!id) {
      return res.status(400).json({ message: "Role id is required" });
    }
    if (!name) {
      return res.status(400).json({ message: "Role name is required" });
    }
    if (name.trim().toLowerCase() === "client") {
      return res.status(403).json({ message: 'Renaming to "client" is not allowed' });
    }

    try {
      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: `
            mutation UpdateRole($id: ID!, $name: String!, $imageUrl: String, $permissionIds: [PermissionWhereUniqueInput!]

              updateRole(
                where: { id: $id }
                data: {
                  name: $name
                  imageUrl: $imageUrl
                  permissions: { set: $permissionIds }
                }
              ) {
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
          variables: { id, name, imageUrl, permissionIds: permissionIds?.map((id: string) => ({ id })) || [] },
        }),
      });

      const result = await response.json();
      if (result.errors) {
        return res.status(500).json({ message: "Failed to update role", errors: result.errors });
      }

      return res.status(200).json(result.data.updateRole);
    } catch (error) {
      return res.status(500).json({ message: "Something went wrong" });
    }
  }

  return res.status(405).json({ message: "Method not allowed" });
}