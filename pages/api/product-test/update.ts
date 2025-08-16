import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL|| 'http://localhost:3000/api/graphql';
if (!GRAPHQL_URL) throw new Error('GRAPHQL URL is missing');

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { id } = req.query;
  const { data } = req.body;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({ error: 'Invalid product ID' });
  }

  const {
    title,
    slug,
    description = '',
    status,
    categoryId,
    content,
    imageUrl,
    galleryUrls,
    variants,
  } = data;

  try {
    const updateProductMutation = {
      query: `
        mutation UpdateProduct($id: ID!, $data: ProductUpdateInput!) {
          updateProduct(where: { id: $id }, data: $data) { id title }
        }
      `,
      variables: {
        id,
        data: {
          title,
          slug: slug || title.toLowerCase().replace(/\s+/g, '-'),
          description,
          status,
          category: { connect: { id: categoryId } },
          content,
          imageUrl,
          galleryUrls,
        },
      },
    };

    const response = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updateProductMutation),
    });

    const result = await response.json();
    if (result.errors) return res.status(400).json({ error: result.errors[0].message });

    // TODO: update variants here too if needed

    return res.status(200).json({ success: true, message: 'Product updated', product: result.data.updateProduct });

  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: msg });
  }
}
