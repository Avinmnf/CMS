import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = 'http://localhost:3000/api/graphql';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { value, attributeId, categoryId } = req.body;

  if (!value || !attributeId || !categoryId) {
    return res.status(400).json({ error: 'value, attributeId, and categoryId are required' });
  }

  // Check if value already exists for this attribute + category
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
        categories {
          id
        }
      }
    }
  `;

  try {
    const checkResponse = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: checkQuery,
        variables: { value, attributeId },
      }),
    });

    const checkJson = await checkResponse.json();

    if (checkJson.errors) {
      return res.status(400).json({ error: checkJson.errors[0].message });
    }

    const existing = checkJson.data?.attributeValues || [];

    // Check if any of them already belongs to the category
    const alreadyExists = existing.some((val: any) =>
      val.categories.some((cat: any) => cat.id === categoryId)
    );

    if (alreadyExists) {
      return res.status(200).json({ message: 'Already exists', existing: true });
    }

    // If not found, create it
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

    const createResponse = await fetch(GRAPHQL_URL, {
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
