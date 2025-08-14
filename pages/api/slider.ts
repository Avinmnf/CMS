// pages/api/sliders/create.ts
import type { NextApiRequest, NextApiResponse } from 'next';
const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}

// Now TS knows graphqlUrl is a string (not undefined)
const graphqlUrl: string = GRAPHQL_URL;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const token = req.cookies['keystonejs-session'];
  const { title, imageUrl, link, priority } = req.body;

  if (!token) {
    return res.status(401).json({ message: 'Authentication token missing' });
  }

  if (!title) {
    return res.status(400).json({ message: 'Title is required' });
  }

  try {
    const response = await fetch(graphqlUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `keystonejs-session=${token}`, // ارسال کوکی برای احراز هویت
      },
      body: JSON.stringify({
        query: `
          mutation CreateSlider($data: SliderCreateInput!) {
            createSlider(data: $data) {
              id
              title
              imageUrl
              link
              priority
            }
          }
        `,
        variables: {
          data: {
            title,
            imageUrl: imageUrl || '',
            link: link || '',
            priority: priority ?? 0,
          },
        },
      }),
    });

    const result = await response.json();

    if (result.errors) {
      console.error('GraphQL Error:', result.errors);
      return res.status(500).json({ message: 'Failed to create slider', errors: result.errors });
    }

    return res.status(200).json(result.data.createSlider);
  } catch (error) {
    console.error('Network Error:', error);
    return res.status(500).json({ message: 'Something went wrong' });
  }
}
