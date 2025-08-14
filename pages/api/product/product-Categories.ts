// pages/api/product-categories.ts
import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const query = `
  query {
    productCategories {
      id
      title
      slug
      description
      imageUrl
      galleryUrls
      attributes
      variants
    }
  }
`;
const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';

  try {
    const response = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });

    const json = await response.json();

    if (json.errors) {
      console.error('GraphQL Error:', json.errors);
      return res.status(400).json({ errors: json.errors });
    }

    return res.status(200).json({ categories: json.data.productCategories });
  } catch (err) {
    console.error('Fetch failed:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}