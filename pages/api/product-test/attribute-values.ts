import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}

// Now TS knows graphqlUrl is a string (not undefined)
const graphqlUrl: string = GRAPHQL_URL;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST' && req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (req.method === 'POST') {
    const { value, attributeId, categoryId } = req.body;

    if (!value || !attributeId || !categoryId) {
      return res.status(400).json({ error: 'value, attributeId, and categoryId are required' });
    }

    const checkQuery = `
      query CheckAttributeValue($value: String!, $attributeId: ID!) {
        attributeValues(
          where: {
            value: { equals: $value }
            attribute: { id: { equals: $attributeId } }
          }
        ) {
          id
          value
          categories { id }
        }
      }
    `;

    try {
      const checkResponse = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: checkQuery, variables: { value, attributeId } }),
      });

      const checkJson = await checkResponse.json();
      const existing = checkJson.data?.attributeValues || [];

      const alreadyExists = existing.some((val: any) =>
        val.categories.some((cat: any) => cat.id === categoryId)
      );

      if (alreadyExists) {
        return res.status(200).json({ message: 'Already exists', existing: true });
      }

      const createMutation = `
        mutation CreateValue($value: String!, $attributeId: ID!, $categoryId: ID!) {
          createAttributeValue(data: {
            value: $value,
            attribute: { connect: { id: $attributeId } },
            categories: { connect: { id: $categoryId } }
          }) {
            id
            value
            attribute { id name }
            categories { id title }
          }
        }
      `;

      const createResponse = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: createMutation,
          variables: { value, attributeId, categoryId },
        }),
      });

      const createJson = await createResponse.json();

      if (createJson.errors) {
        return res.status(400).json({ error: createJson.errors[0].message });
      }

      return res.status(201).json(createJson.data.createAttributeValue);
    } catch (error) {
      return res.status(500).json({ error: (error as Error).message });
    }
  }

  if (req.method === 'DELETE') {
    const { id } = req.body;
    if (!id) return res.status(400).json({ error: 'AttributeValue ID is required' });

    const mutation = `
      mutation DeleteAttributeValue($id: ID!) {
        deleteAttributeValue(where: { id: $id }) {
          id
        }
      }
    `;

    try {
      const response = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: mutation, variables: { id } }),
      });

      const json = await response.json();

      if (json.errors) return res.status(400).json({ error: json.errors[0].message });

      return res.status(200).json({ success: true, data: json.data.deleteAttributeValue });
    } catch (err) {
      return res.status(500).json({ error: (err as Error).message });
    }
  }
}
