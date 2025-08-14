import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    const { id } = req.query;
    if (typeof id !== 'string') {
        return res.status(400).json({ message: 'Invalid category ID' });
    }
    const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';

    const query = `
    query($id: ID!) {
      productCategory(where: { id: $id }) {
        id
        title
        slug
        description
        attributes
        variants
        imageUrl
        galleryUrls
      }
    }
  `;

    try {
        const response = await fetch(GRAPHQL_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query, variables: { id } }),
        });

        const json = await response.json();

        if (json.errors) {
            console.error('GraphQL Error:', json.errors);
            return res.status(400).json({ errors: json.errors });
        }

        if (!json.data.productCategory) {
            return res.status(404).json({ message: 'Category not found' });
        }

        return res.status(200).json(json.data.productCategory);
    } catch (err) {
        console.error('Fetch failed:', err);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
