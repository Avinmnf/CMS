import { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";
  
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  const token = req.cookies['keystonejs-session'];

  const response = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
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

  const result = await response.json();
  res.status(200).json({ role: result.data.role });
}