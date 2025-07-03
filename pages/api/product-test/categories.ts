import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = 'http://localhost:3000/api/graphql';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    const query = `
      query {
        productCategories {
          id
          title
          attributes {
            id
            name
            values {
              id
              value
              categories { id }
            }
          }
        }
      }
    `;

    try {
      const response = await fetch(GRAPHQL_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });

      const { data, errors } = await response.json();

      if (errors) {
        console.error('GraphQL Errors:', errors);
        return res.status(400).json({
          success: false,
          error: errors[0].message
        });
      }

      // Filter values by category ID
      const categories = (data.productCategories || []).map((cat: any) => ({
        ...cat,
        attributes: (cat.attributes || []).map((attr: any) => ({
          ...attr,
          values: (attr.values || []).filter((val: any) =>
            val.categories.some((c: any) => c.id === cat.id)
          ),
        })),
      }));

      return res.status(200).json({
        success: true,
        data: {
          categories
        }
      });

    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('API Error:', error);
      return res.status(500).json({
        success: false,
        error: message
      });
    }
  }

  if (req.method === 'POST') {
    const { title } = req.body;
    if (!title) return res.status(400).json({
      success: false,
      error: 'Title is required'
    });

    const mutation = `
      mutation AddCategory($title: String!) {
        createProductCategory(data: { title: $title, slug: $title }) {
          id
          title
        }
      }
    `;

    try {
      const response = await fetch(GRAPHQL_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: mutation, variables: { title } }),
      });

      const { data, errors } = await response.json();

      if (errors) {
        return res.status(400).json({
          success: false,
          error: errors[0].message
        });
      }

      return res.status(201).json({
        success: true,
        data: data.createProductCategory
      });

    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return res.status(500).json({
        success: false,
        error: message
      });
    }
  }

  return res.status(405).json({
    success: false,
    error: 'Method not allowed'
  });
}
