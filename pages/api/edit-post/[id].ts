import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const postId = req.query.id as string;
  if (!postId) return res.status(400).json({ error: "شناسه پست الزامی است" });

  try {
    // ===== GET post =====
    if (req.method === "GET") {
      const query = `
        query {
          post(where: { id: "${postId}" }) {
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
            publishDate
            isSlider
            isFeature
            isImportant
            isDeleted
            category { id title }
            tags { id name }
          }
        }
      `;

      const gqlRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await gqlRes.json();

      if (data.errors) return res.status(400).json({ error: data.errors });
      if (!data.data.post) return res.status(404).json({ error: "پست پیدا نشد" });

      return res.status(200).json(data.data.post);
    }

    // ===== PUT post =====
    if (req.method === "PUT") {
      const body = req.body;

      const dataInput: any = {
        title: body.title,
        slug: body.slug,
        seoTitle: body.seoTitle,
        seoDescription: body.seoDescription,
        description: body.description,
        canonical: body.canonical,
        imageUrl: body.imageUrl,
        imageAlt: body.imageAlt,
        content: body.content,
        isSlider: body.isSlider || false,
        isFeature: body.isFeature || false,
        isImportant: body.isImportant || false,
        isDeleted: body.isDeleted || false,
        status: body.status || "draft",
      };

      if (body.publishDate) dataInput.publishDate = new Date(body.publishDate).toISOString();
      if (body.categoryId) dataInput.category = { connect: { id: body.categoryId } };
      if (body.tags?.length) {
        dataInput.tags = {
          connect: body.tags.filter((t: any) => t.id).map((t: any) => ({ id: t.id })),
          create: body.tags.filter((t: any) => !t.id).map((t: any) => ({ name: t.name })),
        };
      }

      const mutation = `
        mutation UpdatePost($id: ID!, $data: PostUpdateInput!) {
          updatePost(where: { id: $id }, data: $data) {
            id
            title
            slug
            status
            category { id title }
            tags { id name }
          }
        }
      `;

      const gqlRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables: { id: postId, data: dataInput } }),
      });

      const result = await gqlRes.json();
      if (result.errors) return res.status(400).json({ error: result.errors });

      return res.status(200).json({ success: true, post: result.data.updatePost });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("API Error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
