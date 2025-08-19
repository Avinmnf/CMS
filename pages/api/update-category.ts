// pages/api/update-category.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_CMS_URL || "http://localhost:3000/api/graphql";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res
      .status(405)
      .json({ message: "Method not allowed. Use POST method." });
  }

  const body = req.body;

  try {
    // اگر body.query وجود داشته باشه یعنی فقط داره داده رو میخونه
    if (body.query) {
      const fetchRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: body.query }),
      });

      const data = await fetchRes.json();
      return res.status(200).json(data);
    }

    // اگر داده‌ها برای آپدیت باشن
    const mutation = `
      mutation UpdateCategory($id: ID!, $data: CategoryUpdateInput!) {
        updateCategory(where: { id: $id }, data: $data) {
          id
          title
          slug
          seoTitle
          seoDescription
          description
          imageUrl
          imageAlt
          canonical
          content
        }
      }
    `;

    const variables = {
      id: body.id,
      data: {
        title: body.title,
        slug: body.slug,
        seoTitle: body.seoTitle,
        seoDescription: body.seoDescription,
        description: body.description,
        imageUrl: body.imageUrl,
        imageAlt: body.imageAlt,
        canonical: body.canonical,
        content: body.content,
      },
    };

    const fetchRes = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: mutation, variables }),
    });

    const data = await fetchRes.json();

    if (data.errors) {
      return res.status(400).json({ message: "GraphQL Error", errors: data.errors });
    }

    return res.status(200).json(data);
  } catch (error) {
    console.error("API Error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}
