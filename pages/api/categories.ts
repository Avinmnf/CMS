import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const { action, title, slug, seoTitle, seoDescription, imageUrl, imageAlt, canonical, content, isDeleted } = req.body;

  try {
    let query = '';

    if (action === 'list') {
      // گرفتن همه دسته‌بندی‌ها
      query = `
        query GetCategories {
          categories {
            id
            title
          }
        }
      `;
    } else if (action === 'create') {
      // ایجاد دسته‌بندی جدید
      query = `
        mutation CreateCategory {
          createCategory(data: {
            title: "${title}",
            slug: "${slug}",
            seoTitle: "${seoTitle}",
            seoDescription: "${seoDescription}",
            imageUrl: "${imageUrl}",
            imageAlt: "${imageAlt}",
            canonical: "${canonical}",
            content: ${JSON.stringify(content)},
            isDeleted: ${isDeleted}
          }) {
            id
            title
          }
        }
      `;
    } else {
      return res.status(400).json({ message: 'Invalid action' });
    }

    const response = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });

    const data = await response.json();

    if (data.errors) {
      return res.status(500).json({ message: 'GraphQL Error', errors: data.errors });
    }

    return res.status(200).json({
      message: action === 'create' ? 'دسته بندی ایجاد شد' : 'لیست دسته‌بندی‌ها',
      categories: action === 'list' ? data.data.categories : undefined,
      category: action === 'create' ? data.data.createCategory : undefined,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server Error' });
  }
}
