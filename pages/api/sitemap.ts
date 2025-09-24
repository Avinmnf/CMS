'use client';

import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

const capitalize = (str: string) =>
  str.charAt(0).toUpperCase() + str.slice(1);

const toBoolean = (val: any) => val === true || val === "true" ? true : false;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.cookies["keystonejs-session"];

  try {
    // ==========================
    // POST → مقداردهی نقش نویسنده (authorRole)
    // ==========================
    if (req.method === "POST" && req.query.initAuthor === "true") {
      try {
        const getRoleQuery = `
          query {
            role(where: { name: "author" }) {
              id
              name
            }
          }
        `;

        const roleRes = await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: getRoleQuery }),
        });
        const roleData = await roleRes.json();

        if (!roleData.data?.role) {
          return res.status(404).json({ error: "نقش author پیدا نشد" });
        }

        const authorRole = roleData.data.role;

        const allowedPermissions = ["readPosts", "createPosts"];
        const getPermissionsQuery = `
          query {
            permissions(where: { name: { in: ${JSON.stringify(
              allowedPermissions
            )} } }) {
              id
              name
            }
          }
        `;

        const permRes = await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: getPermissionsQuery }),
        });
        const permData = await permRes.json();

        const authorPermissions = permData.data?.permissions || [];

        const updateRoleMutation = `
          mutation UpdateRole($where: RoleWhereUniqueInput!, $data: RoleUpdateInput!) {
            updateRole(where: $where, data: $data) {
              id
              name
              permissions {
                id
                name
              }
            }
          }
        `;

        const updateRes = await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: updateRoleMutation,
            variables: {
              where: { id: authorRole.id },
              data: {
                permissions: {
                  set: authorPermissions.map((p: any) => ({ id: p.id })),
                },
              },
            },
          }),
        });
        const updateData = await updateRes.json();

        return res.status(200).json({
          success: true,
          role: updateData.data?.updateRole,
        });
      } catch (err: any) {
        console.error("Author role init error:", err);
        return res
          .status(500)
          .json({ error: "خطا در مقداردهی نقش نویسنده", details: err?.message });
      }
    }

    // ==========================
    // GET → دریافت linksCount
    // ==========================
    if (req.method === "GET" && req.query.listKey === "linksCount") {
      try {
        const query = `
          query {
            singleCount: SiteLinksCount(where: { id: "singleton" }) {
              linksCount
            }
            allCounts: SiteLinksCount {
              id
              name
              count
            }
          }
        `;

        const gqlRes = await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ query }),
        });

        const result = await gqlRes.json();
        if (result.errors) return res.status(500).json({ error: result.errors });

        return res.status(200).json({ 
          success: true, 
          data: result.data.allCounts,
          siteLinksCount: result.data.singleCount?.[0] || { linksCount: 200 }
        });
      } catch (err) {
        console.error("Error fetching linksCount:", err);
        return res.status(500).json({ error: "خطا در دریافت linksCount" });
      }
    }

    // ==========================
    // GET → دریافت همه آیتم‌ها بر اساس listKey
    // ==========================
    if (req.method === "GET") {
      const { listKey } = req.query;
      if (!listKey || typeof listKey !== "string") {
        return res.status(400).json({ error: "listKey الزامی است" });
      }

      const validKeys = [
        "posts",
        "categories",
        "images",
        "productCategories",
        "products",
        "organizationals",
        "personalProfiles",
        "pages",
        "users",
        "tags",
      ];

      if (!validKeys.includes(listKey)) {
        return res.status(400).json({ error: `listKey نامعتبر است: ${listKey}` });
      }

      const fieldsByList: Record<string, string[]> = {
        posts: ["id", "title", "imageUrl"],
        categories: ["id", "title","imageUrl"],
          images: [
            "id",
            "filename",
            "url",
            "alt",
            "createdAt",
            "user { id name email }", // رابطه با User
            "folder { id name }",      // رابطه با Folder
          ],
        productCategories: ["id", "title","imageUrl"],
        products: ["id", "title","imageUrl"],
        organizationals: ["id",],
        personalProfiles: ["id"],
        pages: ["id", "title"],
        users: ["id", "name", "email", "role { name }"],
        tags: ["id", "name"],
      };

      let whereClause = "";
      if (listKey === "users") {
        // فیلتر نویسنده بعد از fetch
        whereClause = "";
      }

      const query = `
        query GetItems {
          ${listKey}${whereClause} {
            ${fieldsByList[listKey].join("\n")}
          }
        }
      `;

      const gqlRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ query }),
      });

      const result = await gqlRes.json();
      if (result.errors) return res.status(500).json({ error: result.errors });

      let items = result.data[listKey];

      if (listKey === "users") {
        items = items.filter((u: any) => u.role?.name === "author");
      }

      return res.status(200).json({ success: true, data: items });
    }

    // ==========================
    // POST → آپدیت includeInSitemap / isIndexed / linksCount
    // ==========================
    if (req.method === "POST") {
      const updates: {
        listKey: string;
        itemId?: string;
        includeInSitemap?: boolean | string;
        isIndexed?: boolean | string;
        value?: number;
      }[] = req.body;

      if (!Array.isArray(updates) || updates.length === 0) {
        return res.status(400).json({ error: "بدنه باید آرایه‌ای از آیتم‌ها باشد" });
      }

      const results = [];

      for (const u of updates) {
        if (u.listKey === "linksCount" && u.value !== undefined) {
          const mutation = `
            mutation UpdateSettings($data: SiteLinksCountUpdateInput!) {
              updateSiteLinksCount(where: { id: "singleton" }, data: $data) {
                id
                count
              }
            }
          `;

          try {
            const gqlRes = await fetch(GRAPHQL_URL, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              body: JSON.stringify({
                query: mutation,
                variables: { data: { linksCount: u.value } },
              }),
            });

            const result = await gqlRes.json();
            results.push(result.data.updateSiteLinksCount);
          } catch (err) {
            console.error("Error updating linksCount:", err);
          }

          continue;
        }

        if (!u.listKey || !u.itemId) continue;

        const capitalizedKey =
          u.listKey === "productCategories"
            ? "ProductCategory"
            : u.listKey === "personalProfiles"
            ? "PersonalProfile"
            : u.listKey === "categories"
            ? "Category"
            : u.listKey === "tags"
            ? "Tag"
            : u.listKey === "posts"
            ? "Post"
            : u.listKey === "organizationals"
            ? "Organizational"
            : u.listKey === "products"
            ? "Product"
            :u.listKey === "images"
            ? "Image"
            : capitalize(u.listKey);

        const mutation = `
          mutation UpdateItem($where: ${capitalizedKey}WhereUniqueInput!, $data: ${capitalizedKey}UpdateInput!) {
            update${capitalizedKey}(where: $where, data: $data) {
              id
            }
          }
        `;

        const variables = {
          where: { id: u.itemId },
          data: {
            ...(u.listKey !== "users" && {
              includeInSitemap: toBoolean(u.includeInSitemap),
              isIndexed: toBoolean(u.isIndexed),
            }),
          },
        };

        try {
          const gqlRes = await fetch(GRAPHQL_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ query: mutation, variables }),
          });

          const result = await gqlRes.json();
          if (result.errors) {
            console.error(`GraphQL errors for ${u.listKey}:`, result.errors);
            continue;
          }

          results.push(result.data[`update${capitalizedKey}`]);
        } catch (fetchErr) {
          console.error(`Fetch error for ${u.listKey}:`, fetchErr);
          continue;
        }
      }

      return res.status(200).json({ success: true, items: results });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err: any) {
    console.error("Server error:", err);
    return res
      .status(500)
      .json({ error: "Server error", details: err?.message || err });
  }
}
