import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}

// Now TS knows graphqlUrl is a string (not undefined)
const graphqlUrl: string = GRAPHQL_URL;
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const token = req.cookies['keystonejs-session'];
  const { id, type } = req.query;

  if (!token) {
    return res.status(401).json({ message: 'Auth token missing' });
  }

  if (!id || typeof id !== 'string') {
    return res.status(400).json({ message: 'Invalid ID' });
  }

  if (!type || (type !== 'post' && type !== 'category')) {
    return res.status(400).json({ message: 'Invalid type' });
  }

  // Choose mutation name based on type
  const mutationName = type === 'post' ? 'deletePost' : 'deleteCategory';

  try {
    const response = await fetch(graphqlUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `keystonejs-session=${token}`,
      },
      body: JSON.stringify({
        query: `
          mutation DeleteItem($id: ID!) {
            ${mutationName}(where: { id: $id }) {
              id
            }
          }
        `,
        variables: { id },
      }),
    });

    const result = await response.json();

    if (result.errors) {
      console.error('GraphQL error:', result.errors);
      return res.status(500).json({ message: 'Failed to delete item', errors: result.errors });
    }

    return res.status(200).json({ message: `${type.charAt(0).toUpperCase() + type.slice(1)} deleted successfully` });
  } catch (error) {
    console.error('Network error:', error);
    return res.status(500).json({ message: 'Something went wrong' });
  }
}
