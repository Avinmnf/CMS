import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const {
      title,
      slug,
      seoTitle,
      seoDescription,
      description,
      status,
      publishDate,
      imageUrl,
      galleryUrls,
      attributes,
      variants,
      category
    } = req.body;

    // Validate required fields
    if (!title || !slug || !category?.connect?.id) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Validate variants
    if (!Array.isArray(variants) || variants.length === 0) {
      return res.status(400).json({ message: 'At least one variant is required' });
    }

    const mutation = `
      mutation CreateProduct($data: ProductCreateInput!) {
        createProduct(data: $data) {
          id
          title
          slug
          status
          variants {
            attributes {
              name
              value
            }
            price
            stock
          }
        }
      }
    `;

    const variables = {
      data: {
        title,
        slug,
        seoTitle,
        seoDescription,
        description,
        status,
        publishDate,
        imageUrl,
        galleryUrls,
        attributes,
        variants,
        category
      }
    };

    const response = await fetch('http://localhost:3000/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: mutation,
        variables
      }),
    });

    const json = await response.json();

    if (json.errors) {
      console.error('GraphQL Errors:', json.errors);
      return res.status(400).json({ 
        message: 'Failed to create product',
        errors: json.errors 
      });
    }

    return res.status(200).json(json.data.createProduct);
  } catch (error) {
    console.error('Server error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}