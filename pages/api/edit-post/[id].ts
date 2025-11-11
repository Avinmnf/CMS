// pages/api/posts/[id].ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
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
            faqs { id question answer }  # ✅ include FAQs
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
      if (!data.data.post)
        return res.status(404).json({ error: "پست پیدا نشد" });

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

      const currentPostTags = body.currentTags || [];
      const newTags = body.tags || [];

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
        const exists = newTags.some(
          (t: any) => t.id === tag.id || t.name === tag.name
        );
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
        publishDate: body.publishDate
          ? new Date(body.publishDate).toISOString()
          : null,
        category: body.categoryId
          ? { connect: { id: body.categoryId } }
          : undefined,
      };

      // Related product categories
      const relatedCategoryIds: string[] = body.relatedCategoryIds || [];
      dataInput.relatedCategories = {
        set: relatedCategoryIds.map((id) => ({ id })),
      };

      // Tags operations
      const tagsOperations: any = {};
      if (connectTags.length) tagsOperations.connect = connectTags;
      if (createTags.length) tagsOperations.create = createTags;
      if (disconnectTags.length) tagsOperations.disconnect = disconnectTags;
      if (Object.keys(tagsOperations).length > 0)
        dataInput.tags = tagsOperations;

      // Clean undefined
      Object.keys(dataInput).forEach(
        (key) => dataInput[key] === undefined && delete dataInput[key]
      );

      // 4) Update post
      const updatePostMutation = `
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
        body: JSON.stringify({
          query: updatePostMutation,
          variables: { id: postId, data: dataInput },
        }),
      });

      const result = await gqlRes.json();
      if (result.errors) return res.status(400).json({ error: result.errors });

      const updatedPost = result.data.updatePost;

      // -------------------- Handle FAQs --------------------
      if (Array.isArray(body.faqs)) {
        await handlePostFaqs(updatedPost.id, body.faqs);
      }

      // 6) Return updated post with FAQs
      const fetchUpdatedPostQuery = `
        query GetPost($id: ID!) {
          post(where: { id: $id }) {
            id
            title
            slug
            status
            category { id title }
            tags { id name }
            relatedCategories { id title }
            faqs { id question answer }
          }
        }
      `;
      const finalRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: fetchUpdatedPostQuery,
          variables: { id: updatedPost.id },
        }),
      });
      const finalJson = await finalRes.json();

      return res.status(200).json({ success: true, post: finalJson.data.post });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("API Error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}

// -------------------- FAQ helpers --------------------
async function handlePostFaqs(
  postId: string,
  faqs: { id?: string; question: string; answer: string }[]
) {
  // 1) Fetch existing FAQs
  const query = {
    query: `
      query GetPostFaqs($id: ID!) {
        post(where: { id: $id }) {
          faqs { id question answer }
        }
      }
    `,
    variables: { id: postId },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(query),
  });
  const json = await res.json();
  const existingFaqs: { id: string; question: string; answer: string }[] =
    json.data?.post?.faqs || [];

  const existingById = new Map(existingFaqs.map((f) => [f.id, f]));
  const incomingIds = new Set<string>();

  // 2) Update existing or create new
  for (const faq of faqs) {
    if (faq.id && existingById.has(faq.id)) {
      incomingIds.add(faq.id);
      await updatePostFaq(faq.id, faq);
    } else {
      await createPostFaq(postId, faq);
    }
  }

  // 3) Delete removed FAQs
  for (const existing of existingFaqs) {
    if (!incomingIds.has(existing.id)) {
      await deletePostFaq(existing.id);
    }
  }
}

async function createPostFaq(
  postId: string,
  faq: { question: string; answer: string }
) {
  const mutation = {
    query: `
      mutation CreateFAQ($data: FAQCreateInput!) {
        createFAQ(data: $data) { id }
      }
    `,
    variables: {
      data: {
        post: { connect: { id: postId } },
        question: faq.question,
        answer: faq.answer,
      },
    },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mutation),
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
}

async function updatePostFaq(
  faqId: string,
  faq: { question: string; answer: string }
) {
  const mutation = {
    query: `
      mutation UpdateFAQ($id: ID!, $data: FAQUpdateInput!) {
        updateFAQ(where: { id: $id }, data: $data) { id }
      }
    `,
    variables: { id: faqId, data: { question: faq.question, answer: faq.answer } },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mutation),
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
}

async function deletePostFaq(faqId: string) {
  const mutation = {
    query: `
      mutation DeleteFAQ($id: ID!) {
        deleteFAQ(where: { id: $id }) { id }
      }
    `,
    variables: { id: faqId },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mutation),
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
}
