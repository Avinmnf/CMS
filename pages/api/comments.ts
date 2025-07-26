// pages/api/comments.ts
import { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const { fullName, email, subject, body, contentType = 'post', parentId } = req.body;

  const mutation = `
    mutation CreateComment($data: CommentCreateInput!) {
      createComment(data: $data) {
        id
      }
    }
  `;

  const variables = {
    data: {
      fullName,
      email,
      subject,
      body,
      contentType,
      status: 'pending',
      ...(parentId ? { parent: { connect: { id: parentId } } } : {}),
    },
  };

  try {
    const response = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: mutation, variables }),
    });

    const json = await response.json();

    if (json.errors) {
      console.error(json.errors);
      return res.status(500).json({ message: 'GraphQL Error', errors: json.errors });
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Request Failed' });
  }
}
