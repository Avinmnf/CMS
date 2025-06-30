import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });

  const {
    title,
    slug,
    seoTitle,
    seoDescription,
    description,
    status,
    imageUrl,
    galleryUrls,
    attributes,
    variants,
  } = req.body;

  const mutation = `
    mutation CreateProduct($data: ProductCreateInput!) {
      createProduct(data: $data) {
        id
        title
        slug
        seoTitle
        seoDescription
        imageUrl
        galleryUrls
        attributes
        variants
      }
    }
  `;
  const data = {
    title,
    slug,
    seoTitle,
    seoDescription,
    status,
    imageUrl,
    description: description || {},      // ensure it's an object or valid JSON
    galleryUrls: Array.isArray(galleryUrls) ? galleryUrls : [],
    attributes: Array.isArray(attributes) ? attributes : [],
    variants: Array.isArray(variants) ? variants : [],
  };

  try {
    const response = await fetch('http://localhost:3000/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: mutation,
        variables: { data },
      }),
    });

    const json = await response.json();

    if (json.errors) {
      console.error('GraphQL Errors:', JSON.stringify(json.errors, null, 2));
      return res.status(400).json({ errors: json.errors });
    }

    return res.status(200).json(json.data);
  } catch (error) {
    return res.status(500).json({ message: 'Internal server error', error: (error as Error).message });
  }
}
