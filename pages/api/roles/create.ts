// pages/api/roles/create.ts
import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}

const graphqlUrl: string = GRAPHQL_URL;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const token = req.cookies['keystonejs-session'];
  const { name } = req.body;

  if (!token) {
    return res.status(401).json({ message: 'Authentication token missing' });
  }

  if (!name || typeof name !== 'string') {
    return res.status(400).json({ message: 'Role name is required' });
  }

  try {
    const response = await fetch(graphqlUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `keystonejs-session=${token}`,
      },
      body: JSON.stringify({
        query: `
          mutation CreateRole($name: String!) {
            createRole(data: { name: $name }) {
              id
              name
            }
          }
        `,
        variables: {
          name,
        },
      }),
    });

    const result = await response.json();

    if (result.errors) {
      console.error('GraphQL Error:', result.errors);
      return res.status(500).json({ message: 'Failed to create role', errors: result.errors });
    }

    return res.status(200).json(result.data.createRole);
  } catch (error) {
    console.error('Network Error:', error);
    return res.status(500).json({ message: 'Something went wrong' });
  }
}
