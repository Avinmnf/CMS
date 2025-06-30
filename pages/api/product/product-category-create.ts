import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST')
    return res.status(405).json({ message: 'Method not allowed' });

  const { title, slug, seoTitle, seoDescription, description } = req.body;

  const mutation = `
    mutation CreateProductCategory($data: ProductCategoryCreateInput!) {
      createProductCategory(data: $data) {
        id
        title
        slug
        description
      }
    }
  `;

  const variables = {
    data: {
      title,
      slug,
      description,
      // Add SEO fields if you've defined them in the schema
      // seoTitle,
      // seoDescription
    },
  };

  try {
    const response = await fetch('http://localhost:3000/api/graphql', {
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
