// pages/api/posts/[id].ts
import type { NextApiRequest, NextApiResponse } from "next";

const endpoint =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;

  if (!id || typeof id !== "string") {
    return res.status(400).json({ error: "Invalid post id" });
  }

  // ================= GET POST =================
  if (req.method === "GET") {
    try {
      const query = `
        query GetPost($id: ID!) {
          post(where: { id: $id }) {
            id
            title
            slug
            seoTitle
            seoDescription
            description
            canonical
            imageUrl
            imageAlt
            content
            status
            isSlider
            isFeature
            isImportant
            isDeleted
            category { id title }
            tags { id name }
            publishDate
          }
        }
      `;

      const gqlRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { id } }),
      });

      const result = await gqlRes.json();

      if (result.errors) {
        return res.status(400).json({ error: result.errors });
      }

      return res.status(200).json({ post: result.data.post });
    } catch (err) {
      console.error("API GET Error:", err);
      return res.status(500).json({ error: "Server error" });
    }
  }

  // ================= PUT (UPDATE POST) =================
  if (req.method === "PUT") {
    try {
      const {
        title,
        slug,
        seoTitle,
        seoDescription,
        description,
        canonical,
        imageUrl,
        imageAlt,
        content,
        status,
        isSlider,
        isFeature,
        isImportant,
        isDeleted,
        categoryId,
        tags = [], // [{id?: string, name: string}]
        publishDate,
      } = req.body;

      // گرفتن همه تگ‌های موجود
      const allTagsQuery = `query { tags { id name } }`;
      const allTagsRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: allTagsQuery }),
      });
      const allTagsJson = await allTagsRes.json();
      const existingTags = allTagsJson.data?.tags || [];

      // تفکیک تگ‌های جدید و قدیمی
      const connectTags: { id: string }[] = [];
      const createTags: { name: string }[] = [];

      tags.forEach((tag: { id?: string; name: string }) => {
        if (tag.id) connectTags.push({ id: tag.id });
        else {
          const found = existingTags.find((t: any) => t.name === tag.name);
          if (found) connectTags.push({ id: found.id });
          else createTags.push({ name: tag.name });
        }
      });

      // آماده کردن داده برای آپدیت
      const dataToUpdate: any = {
        title,
        slug,
        seoTitle,
        seoDescription,
        description,
        canonical,
        imageUrl,
        imageAlt,
        content,
        status,
        isSlider,
        isFeature,
        isImportant,
        isDeleted,
        publishDate: publishDate ? new Date(publishDate).toISOString() : null,
        category: categoryId ? { connect: { id: categoryId } } : undefined,
      };

      if (connectTags.length > 0 || createTags.length > 0) {
        dataToUpdate.tags = {
          ...(connectTags.length ? { connect: connectTags } : {}),
          ...(createTags.length ? { create: createTags } : {}),
        };
      }

      // حذف مقادیر undefined
      Object.keys(dataToUpdate).forEach(
        (key) => dataToUpdate[key] === undefined && delete dataToUpdate[key]
      );

      const updatePostMutation = `
        mutation UpdatePost($id: ID!, $data: PostUpdateInput!) {
          updatePost(where: { id: $id }, data: $data) {
            id
            title
            tags { id name }
            status
          }
        }
      `;

      const gqlRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: updatePostMutation,
          variables: { id, data: dataToUpdate },
        }),
      });

      const result = await gqlRes.json();

      if (result.errors) {
        console.error("GraphQL errors:", result.errors);
        return res.status(400).json({ error: result.errors });
      }

      return res.status(200).json({ success: true, post: result.data.updatePost });
    } catch (err) {
      console.error("API PUT Error:", err);
      return res.status(500).json({ error: "Server error" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
