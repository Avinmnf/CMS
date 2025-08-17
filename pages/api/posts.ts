// pages/api/posts.ts
import type { NextApiRequest, NextApiResponse } from 'next';

const endpoint = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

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
      isSlider = false,
      isFeature = false,
      isImportant = false,
      isDeleted = false,
      postStatus = 'draft',
      publishDate,
      categoryId,
      tags = [], // [{id?: string, name: string}]
    } = req.body;

    // دریافت همه تگ‌ها
    const allTagsQuery = `query { tags { id name } }`;
    const allTagsRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: allTagsQuery }),
    });
    const allTagsJson = await allTagsRes.json();
    const existingTags = allTagsJson.data?.tags || [];

    const tagIdsToConnect: string[] = [];
    const newTags: string[] = [];

    // دسته‌بندی تگ‌های موجود و جدید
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
          ${newTags.map((_, i) => `tag${i}: createTag(data: { name: "${newTags[i].replace(/"/g, '\\"')}" }) { id }`).join('\n')}
        }
      `;
      const createTagsRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: createTagsMutation }),
      });
      const createTagsJson = await createTagsRes.json();
      newTagIds = Object.values(createTagsJson.data || {}).map((t: any) => t.id);
    }

    const allTagIds = [...tagIdsToConnect, ...newTagIds];

    // آماده‌سازی variables برای mutation
    const variables: any = {
      data: {
        title,
        slug,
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
        status: publishDate ? 'scheduled' : postStatus,
      },
    };

    if (publishDate) {
      variables.data.publishDate = new Date(publishDate).toISOString();
    }
    if (categoryId) {
      variables.data.category = { connect: { id: categoryId } };
    }
    if (allTagIds.length) {
      variables.data.tags = { connect: allTagIds.map(id => ({ id })) };
    }

    // ایجاد پست
    const mutation = `
      mutation CreatePost($data: PostCreateInput!) {
        createPost(data: $data) { id }
      }
    `;

    const gqlRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: mutation, variables }),
    });

    const data = await gqlRes.json();

    if (data.errors) {
      console.error('GraphQL Errors:', data.errors);
      return res.status(400).json({ error: data.errors });
    }

    return res.status(200).json({ success: true, post: data.data.createPost });
  } catch (err) {
    console.error('API Error:', err);
    return res.status(500).json({ error: 'Server error', details: err });
  }
}
