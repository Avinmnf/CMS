import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}

// Now TS knows graphqlUrl is a string (not undefined)
const graphqlUrl: string = GRAPHQL_URL;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name, categoryIds } = req.body;

  if (!name || !categoryIds || !Array.isArray(categoryIds) || categoryIds.length === 0) {
    return res.status(400).json({ error: 'name and categoryIds (non-empty array) are required' });
  }

  const categoryId = categoryIds[0]; // only support single-category logic

  const checkQuery = `
    query FindAttributeByNameInCategory($name: String!, $categoryId: ID!) {
      productCategory(where: { id: $categoryId }) {
        attributes(where: { name: { equals: $name } }) {
          id
          name
          categories { id title }
        }
      }
    }
  `;

  try {
    // Check if attribute already exists in this category
    const checkResponse = await fetch(graphqlUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: checkQuery,
        variables: { name, categoryId },
      }),
    });

    const checkData = await checkResponse.json();

    if (checkData.errors) {
      return res.status(400).json({ error: checkData.errors[0].message });
    }

    const existingAttrs = checkData?.data?.productCategory?.attributes || [];

    if (existingAttrs.length > 0) {
      return res.status(200).json(existingAttrs[0]);
    }

    // Create new attribute and connect to category
    const createMutation = `
      mutation CreateAttribute($name: String!, $categoryId: ID!) {
        createAttribute(data: {
          name: $name,
          categories: { connect: { id: $categoryId } }
        }) {
          id
          name
          categories { id title }
        }
      }
    `;

    const createResponse = await fetch(graphqlUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: createMutation,
        variables: {
          name,
          categoryId,
        },
      }),
    });

    const createData = await createResponse.json();

    if (createData.errors) {
      return res.status(400).json({ error: createData.errors[0].message });
    }

    return res.status(201).json(createData.data.createAttribute);
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
}
