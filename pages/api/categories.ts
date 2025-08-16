import type { NextApiRequest, NextApiResponse } from 'next';


export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const { title, slug, seoTitle, seoDescription, imageUrl, imageAlt, canonical, content, isDeleted } = req.body;

  const mutation = `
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

  try {
    const response = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: mutation }),
    });

    const data = await response.json();

    if (data.errors) {
      return res.status(500).json({ message: 'GraphQL Error', errors: data.errors });
    }

    return res.status(200).json({ message: 'دسته بندی ایجاد شد', category: data.data.createCategory });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server Error' });
  }
}
