import { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end();

  const { id } = req.query;
  if (!id) return res.status(400).json({ error: 'Missing role ID' });

  const token = req.cookies['keystonejs-session'];
  if (!token) return res.status(401).json({ error: 'Unauthorized: No session token' });

  try {
    const response = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // ارسال کوکی برای احراز هویت
        Cookie: `keystonejs-session=${token}`,
      },
      body: JSON.stringify({
        query: `
          query GetRole($id: ID!) {
            role(where: { id: $id }) {
              id
              name
              permissions { id name }
            }
          }
        `,
        variables: { id },
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('GraphQL fetch failed:', text);
      return res.status(response.status).json({ error: text });
    }

    const result = await response.json();
    if (result.errors) {
      console.error('GraphQL errors:', result.errors);
      return res.status(500).json({ errors: result.errors });
    }

    return res.status(200).json({ role: result.data.role });
  } catch (err) {
    console.error('Unexpected error:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
