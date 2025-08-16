import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const {
    id,
    title,
    slug,
    seoTitle,
    seoDescription,
    description,
    imageUrl,
    imageAlt,
    canonical,
    content,
  } = req.body;

  if (!id) {
    return res.status(400).json({ message: 'ID دسته‌بندی مشخص نشده' });
  }

  const mutation = `
    mutation {
      updateCategory(
        where: { id: "${id}" },
        data: {
          title: "${title}",
          slug: "${slug}",
          seoTitle: "${seoTitle}",
          seoDescription: "${seoDescription}",
          description: "${description}",
          imageUrl: "${imageUrl}",
          imageAlt: "${imageAlt}",
          canonical: "${canonical}",
          content: ${JSON.stringify(content)}
        }
      ) {
        id
        title
      }
    }
  `;

  try {
    const response = await fetch("http://localhost:3000/api/graphql", {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: mutation }),
    });

    const data = await response.json();

    if (data.errors) {
      return res.status(500).json({ message: 'GraphQL Error', errors: data.errors });
    }

    return res.status(200).json({ message: 'دسته‌بندی بروزرسانی شد', category: data.data.updateCategory });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server Error' });
  }
}
