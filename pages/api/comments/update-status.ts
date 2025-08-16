import type { NextApiRequest, NextApiResponse } from "next";
import { GraphQLClient, gql } from "graphql-request";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
const graphql = new GraphQLClient(GRAPHQL_URL);

const UPDATE_COMMENT_STATUS = gql`
  mutation UpdateCommentStatus($id: ID!, $status: String!) {
    updateComment(where: { id: $id }, data: { status: $status }) {
      id
      status
    }
  }
`;


interface UpdateStatusResponse {
  updateComment: {
    id: string;
    status: string;
  };
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id, status } = req.body;

  if (!id || !status) {
    return res.status(400).json({ error: "Missing id or status" });
  }

  if (!["pending", "approved", "rejected"].includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }

  try {
    const data = await graphql.request<UpdateStatusResponse>(
      UPDATE_COMMENT_STATUS,
      { id, status }
    );
    res.status(200).json({ comment: data.updateComment });
  } catch (error) {
    console.error("GraphQL error:", error);
    res.status(500).json({ error: "Failed to update comment status" });
  }
}
