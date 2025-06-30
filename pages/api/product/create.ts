import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });

  const { title, slug, description, status, imageId, galleryIds, categoryId, attributes, variants } = req.body;

  // Prepare GraphQL mutation string
  const mutation = `
    mutation CreateProduct($data: ProductCreateInput!) {
      createProduct(data: $data) {
        id
        title
        slug
      }
    }
  `;

  // Build variables object, remove undefined values
  const data: any = {
    title,
    slug,
    description,
    status,
    attributes,
    variants,
  };
  if (imageId) data.image = { connect: { id: imageId } };
  if (galleryIds?.length) data.gallery = { connect: galleryIds.map((id: string) => ({ id })) };
  if (categoryId) data.category = { connect: { id: categoryId } };

  try {
    // Call Keystone GraphQL endpoint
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
      return res.status(400).json({ errors: json.errors });
    }
    return res.status(200).json(json.data);
  } catch (error) {
    return res.status(500).json({ message: 'Internal server error', error: (error as Error).message });
  }
}
