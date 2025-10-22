// pages/api/posts/[id].ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const postId = req.query.id as string;
  if (!postId) return res.status(400).json({ error: "شناسه پست الزامی است" });

  try {
    // ===== GET post =====
    if (req.method === "GET") {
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
            videoUrl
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
            relatedCategories { id title } 
          }
        }
      `;

      const gqlRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { id: postId } }),
      });

      const data = await gqlRes.json();
      if (data.errors) return res.status(400).json({ error: data.errors });
      if (!data.data.post) return res.status(404).json({ error: "پست پیدا نشد" });

      return res.status(200).json(data.data.post);
    }

    // ===== PUT post =====
    if (req.method === "PUT") {
      const body = req.body;

      // 1) Fetch all existing tags
      const allTagsQuery = `query { tags { id name } }`;
      const allTagsRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: allTagsQuery }),
      });
      const allTagsJson = await allTagsRes.json();
      const existingTags = allTagsJson.data?.tags || [];

      // 2) Determine connect, create, disconnect for tags
      const connectTags: { id: string }[] = [];
      const createTags: { name: string }[] = [];
      const disconnectTags: { id: string }[] = [];

      const currentPostTags = body.currentTags || []; // tags currently in post
      const newTags = body.tags || []; // tags submitted in form

      newTags.forEach((tag: { id?: string; name: string }) => {
        if (tag.id) {
          connectTags.push({ id: tag.id });
        } else {
          const found = existingTags.find((t: any) => t.name === tag.name);
          if (found) connectTags.push({ id: found.id });
          else createTags.push({ name: tag.name });
        }
      });

      currentPostTags.forEach((tag: { id: string; name: string }) => {
        const exists = newTags.some((t: any) => t.id === tag.id || t.name === tag.name);
        if (!exists) disconnectTags.push({ id: tag.id });
      });

      // 3) Prepare update payload
      const dataInput: any = {
        title: body.title,
        slug: body.slug,
        seoTitle: body.seoTitle,
        seoDescription: body.seoDescription,
        description: body.description,
        canonical: body.canonical,
        imageUrl: body.imageUrl,
        videoUrl: body.videoUrl,
        imageAlt: body.imageAlt,
        content: body.content,
        isSlider: body.isSlider || false,
        isFeature: body.isFeature || false,
        isImportant: body.isImportant || false,
        isDeleted: body.isDeleted || false,
        status: body.status || "draft",
        publishDate: body.publishDate ? new Date(body.publishDate).toISOString() : null,
        category: body.categoryId ? { connect: { id: body.categoryId } } : undefined,
      };

      // 4) Related product categories → use relatedCategories
      const relatedCategoryIds: string[] = body.relatedCategoryIds || [];
      dataInput.relatedCategories = {
        set: relatedCategoryIds.map((id) => ({ id })),
      };

      // 5) Tags operations
      const tagsOperations: any = {};
      if (connectTags.length) tagsOperations.connect = connectTags;
      if (createTags.length) tagsOperations.create = createTags;
      if (disconnectTags.length) tagsOperations.disconnect = disconnectTags;
      if (Object.keys(tagsOperations).length > 0) dataInput.tags = tagsOperations;

      // 6) Clean undefined
      Object.keys(dataInput).forEach(
        (key) => dataInput[key] === undefined && delete dataInput[key]
      );

      // 7) Mutation
      const mutation = `
        mutation UpdatePost($id: ID!, $data: PostUpdateInput!) {
          updatePost(where: { id: $id }, data: $data) {
            id
            title
            slug
            status
            category { id title }
            tags { id name }
            relatedCategories { id title }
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
