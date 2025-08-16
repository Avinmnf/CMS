import { NextApiRequest, NextApiResponse } from 'next';
import { GraphQLClient, gql } from 'graphql-request';
const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';

const graphql = new GraphQLClient(GRAPHQL_URL, {
  headers: {},
});

const GET_PENDING_COMMENTS = gql`
  query GetPendingComments {
    comments(where: { status: { equals: "pending" } }, orderBy: { createdAt: desc }) {
      id
      fullName
      email
      subject
      body
      createdAt
    }
  }
`;

// تعریف تایپ خروجی کوئری
interface Comment {
  id: string;
  fullName: string;
  email: string;
  subject?: string;
  body: string;
  createdAt: string;
}

interface GetPendingCommentsResponse {
  comments: Comment[];
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end('Method Not Allowed');

  try {
    const data: GetPendingCommentsResponse = await graphql.request(GET_PENDING_COMMENTS);
    res.status(200).json(data.comments);
  } catch (error) {
    console.error('Error loading pending comments:', error);
    res.status(500).json({ error: 'Failed to load comments' });
  }
}
