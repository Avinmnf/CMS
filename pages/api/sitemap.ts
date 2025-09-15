// pages/api/sitemap.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

const capitalize = (str: string) =>
  str.charAt(0).toUpperCase() + str.slice(1);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.cookies["keystonejs-session"];

  try {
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
        "organizational",
        "personalProfiles",
        "pages",
        "users",
        "tags",
      ];

      if (!validKeys.includes(listKey)) {
        return res.status(400).json({ error: `listKey نامعتبر است: ${listKey}` });
      }

      const fieldsByList: Record<string, string[]> = {
        posts: ["id", "title", "includeInSitemap", "isIndexed"],
        categories: ["id", "title", "includeInSitemap", "isIndexed"],
        images: ["id", "includeInSitemap", "isIndexed"],
        productCategories: ["id", "title", "includeInSitemap", "isIndexed"],
        products: ["id", "title", "includeInSitemap", "isIndexed"],
        organizational: ["id", "includeInSitemap", "isIndexed"],
        personalProfiles: ["id", "includeInSitemap", "isIndexed"],
        pages: ["id", "title", "includeInSitemap", "isIndexed"],
        users: ["id", "name", "includeInSitemap", "isIndexed"],
        tags: ["id", "name", "includeInSitemap", "isIndexed"],
      };

      const query = `
        query GetItems {
          ${listKey} {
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

      return res.status(200).json({ success: true, data: result.data[listKey] });
    }

    // ==========================
    // POST → آپدیت includeInSitemap / isIndexed
    // ==========================
    if (req.method === "POST") {
      const updates: {
        listKey: string;
        itemId: string;
        includeInSitemap: boolean;
        isIndexed: boolean;
      }[] = req.body;

      if (!Array.isArray(updates) || updates.length === 0) {
        return res.status(400).json({ error: "بدنه باید آرایه‌ای از آیتم‌ها باشد" });
      }

      const results = [];

      for (const u of updates) {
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
         :u.listKey==="posts"
         ? "Post"
         :u.listKey==="organizationals"
          ? "Organizational" 
          :u.listKey==="products"
          ? "Product"
         : capitalize(u.listKey);

        const mutation = `
          mutation UpdateItem($where: ${capitalizedKey}WhereUniqueInput!, $data: ${capitalizedKey}UpdateInput!) {
            update${capitalizedKey}(where: $where, data: $data) {
              id
              includeInSitemap
              isIndexed
            }
          }
        `;

        const variables = {
          where: { id: u.itemId },
          data: {
            includeInSitemap: !!u.includeInSitemap,
            isIndexed: !!u.isIndexed,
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
