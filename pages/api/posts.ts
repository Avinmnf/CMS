// pages/api/posts.ts
import type { NextApiRequest, NextApiResponse } from 'next';

const endpoint = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!['POST', 'PUT'].includes(req.method || '')) {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const {
      id, // اگر id باشد، یعنی ویرایش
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
      tags = [], // [{id?: string; name: string}]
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

    // آماده‌سازی data برای create یا update
    const dataInput: any = {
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
    };

    if (publishDate) dataInput.publishDate = new Date(publishDate).toISOString();
    if (categoryId) dataInput.category = { connect: { id: categoryId } };
    if (allTagIds.length) dataInput.tags = { connect: allTagIds.map(id => ({ id })) };

    let gqlQuery = '';
    let variables = {};

    if (id) {
      // ============ UPDATE ============
      gqlQuery = `
        mutation UpdatePost($id: ID!, $data: PostUpdateInput!) {
          updatePost(where: { id: $id }, data: $data) {
            id title slug status tags { id name } category { id title }
          }
        }
      `;
      variables = { id, data: dataInput };
    } else {
      // ============ CREATE ============
      gqlQuery = `
        mutation CreatePost($data: PostCreateInput!) {
          createPost(data: $data) { id title slug status tags { id name } category { id title } }
        }
      `;
      variables = { data: dataInput };
    }

    const gqlRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: gqlQuery, variables }),
    });

    const data = await gqlRes.json();
    if (data.errors) {
      console.error('GraphQL Errors:', data.errors);
      return res.status(400).json({ error: data.errors });
    }

    return res.status(200).json({ success: true, post: id ? data.data.updatePost : data.data.createPost });
  } catch (err) {
    console.error('API Error:', err);
    return res.status(500).json({ error: 'Server error', details: err });
  }
}
