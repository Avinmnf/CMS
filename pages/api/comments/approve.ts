import { NextApiRequest, NextApiResponse } from 'next';
import { GraphQLClient, gql } from 'graphql-request';
const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';

const graphql = new GraphQLClient(GRAPHQL_URL, {
  headers: {},
});

const APPROVE_COMMENT_MUTATION = gql`
  mutation ApproveComment($id: ID!) {
    updateComment(where: { id: $id }, data: { status: "approved" }) {
      id
      status
    }
  }
`;

interface ApproveCommentResponse {
  updateComment: {
    id: string;
    status: string;
  };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).end('Method Not Allowed');
  }

  try {
    const { id } = req.body;
    if (!id) return res.status(400).json({ success: false, error: 'Missing comment ID' });

    const data: ApproveCommentResponse = await graphql.request(APPROVE_COMMENT_MUTATION, { id });
    res.status(200).json({ success: true, comment: data.updateComment });
  } catch (error) {
    console.error('Error approving comment:', error);
    res.status(500).json({ success: false, error: 'Failed to approve comment' });
  }
}
