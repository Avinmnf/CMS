import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';

  if (req.method !== 'POST')
    return res.status(405).json({ message: 'Method not allowed' });

  const {
    title,
    slug,
    description,
    imageUrl,
    galleryUrls, // ✅ added
    attributes,  // from req.body
    variants, 
  } = req.body;

  const mutation = `
  mutation CreateProductCategory($data: ProductCategoryCreateInput!) {
    createProductCategory(data: $data) {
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

const variables = {
  data: {
    title,
    slug,
    description,
    imageUrl,
    galleryUrls,
    attributes,  // from req.body
    variants,    // from req.body
  },
};


  try {
    const response = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: mutation, variables }),
    });

    const json = await response.json();

    if (json.errors) {
      console.error('GraphQL Error:', json.errors);
      return res.status(400).json({ errors: json.errors });
    }

    return res.status(200).json(json.data.createProductCategory);
  } catch (err) {
    console.error('Request failed:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}
