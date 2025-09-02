import type { NextApiRequest, NextApiResponse } from "next";

const endpoint =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    // ===== GET: لیست پست‌ها =====
    if (req.method === "GET") {
      const gqlQuery = `
        query {
          posts(orderBy: { createdAt: desc }) {
            id
            title
            slug
            seoDescription
            createdAt
            imageUrl
            imageAlt
            status
          }
        }
      `;
      const gqlRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: gqlQuery }),
      });
      const data = await gqlRes.json();

      if (data.errors) {
        console.error("GraphQL Errors (GET):", data.errors);
        return res.status(400).json({ error: data.errors });
      }

      return res.status(200).json(data.data.posts);
    }

    // ===== POST / PUT: ایجاد یا ویرایش پست =====
    if (["POST", "PUT"].includes(req.method || "")) {
      const {
        id,
        title,
        slug,
        seoTitle,
        seoDescription,
        description,
        canonical,
        imageUrl,
        imageAlt,
        content,
        isSlider = false,
        isFeature = false,
        isImportant = false,
        isDeleted = false,
        postStatus = "draft",
        publishDate,
        categoryId,
        tags = [],
      } = req.body;

      const finalSlug = slug || title.trim().replace(/\s+/g, "-").toLowerCase();

      // دریافت همه تگ‌ها
      const allTagsQuery = `query { tags { id name } }`;
      const allTagsRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: allTagsQuery }),
      });
      const allTagsJson = await allTagsRes.json();
      const existingTags = allTagsJson.data?.tags || [];

      const tagIdsToConnect: string[] = [];
      const newTags: string[] = [];

      tags.forEach((tag: { id?: string; name: string }) => {
        if (tag.id) tagIdsToConnect.push(tag.id);
        else {
          const found = existingTags.find((t: any) => t.name === tag.name);
          if (found) tagIdsToConnect.push(found.id);
          else newTags.push(tag.name);
        }
      });

      // ایجاد تگ‌های جدید
      let newTagIds: string[] = [];
      if (newTags.length) {
        const createTagsMutation = `
          mutation {
            ${newTags
              .map(
                (_, i) =>
                  `tag${i}: createTag(data: { name: "${newTags[i].replace(
                    /"/g,
                    '\\"'
                  )}" }) { id }`
              )
              .join("\n")}
          }
        `;
        const createTagsRes = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: createTagsMutation }),
        });
        const createTagsJson = await createTagsRes.json();
        newTagIds = Object.values(createTagsJson.data || {}).map(
          (t: any) => t.id
        );
      }

      const allTagIds = [...tagIdsToConnect, ...newTagIds];

      // آماده‌سازی data
      const dataInput: any = {
        title,
        slug: finalSlug,
        seoTitle,
        seoDescription,
        description,
        canonical,
        imageUrl,
        imageAlt,
        content,
        isSlider,
        isFeature,
        isImportant,
        isDeleted,
        status: publishDate ? "scheduled" : postStatus,
      };

      if (publishDate)
        dataInput.publishDate = new Date(publishDate).toISOString();
      if (categoryId) dataInput.category = { connect: { id: categoryId } };
      if (allTagIds.length)
        dataInput.tags = { connect: allTagIds.map((id) => ({ id })) };

      let gqlQuery = "";
      let variables = {};

      if (id) {
        gqlQuery = `
          mutation UpdatePost($id: ID!, $data: PostUpdateInput!) {
            updatePost(where: { id: $id }, data: $data) {
              id title slug status tags { id name } category { id title }
            }
          }
        `;
        variables = { id, data: dataInput };
      } else {
        gqlQuery = `
          mutation CreatePost($data: PostCreateInput!) {
            createPost(data: $data) {
              id title slug status tags { id name } category { id title }
            }
          }
        `;
        variables = { data: dataInput };
      }

      const gqlRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: gqlQuery, variables }),
      });

      const resultData = await gqlRes.json();

      if (resultData.errors) {
        console.error("GraphQL Errors (POST/PUT):", resultData.errors);
        return res.status(400).json({ error: resultData.errors });
      }

      const postData = id
        ? resultData.data.updatePost
        : resultData.data.createPost;

      if (!postData || !postData.id) {
        return res.status(500).json({ error: "Post creation/updation failed" });
      }

      return res.status(200).json({ success: true, post: postData });
    }

    // ===== DELETE =====
    if (req.method === "DELETE") {
      const { id, ids } = req.query;

      // ---- single delete
      if (id && typeof id === "string") {
        const gqlQuery = `
      mutation DeletePost($id: ID!) {
        deletePost(where: { id: $id }) { id }
      }
    `;
        const variables = { id };

        const gqlRes = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: gqlQuery, variables }),
        });

        const data = await gqlRes.json();
        if (data.errors) {
          return res.status(400).json({ error: data.errors });
        }

        return res.status(200).json({ success: true });
      }

      // ---- bulk delete
if (ids && typeof ids === "string") {
  const idList = ids.split(",").map((s) => s.trim()).filter(Boolean);

  if (idList.length === 0) {
    return res.status(400).json({ error: "لیست شناسه‌ها الزامی است" });
  }
  const gqlQuery = `
    mutation BulkDeletePosts($where: [PostWhereUniqueInput!]!) {
      deletePosts(where: $where) { id }
    }
  `;
  const variables = { where: idList.map((id) => ({ id })) };

        const gqlRes = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: gqlQuery, variables }),
        });

        const data = await gqlRes.json();
        if (data.errors) {
          return res.status(400).json({ error: data.errors });
        }

        return res
          .status(200)
          .json({ success: true, deleted: data.data.deletePosts });
      }

      return res.status(400).json({ error: "شناسه معتبر ارسال نشده است" });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("API Error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
