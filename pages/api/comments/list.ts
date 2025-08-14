import type { NextApiRequest, NextApiResponse } from "next";
import { GraphQLClient, gql } from "graphql-request";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';

const GET_ALL_COMMENTS = gql`
  query GetAllComments {
    comments(orderBy: { createdAt: desc }) {
      id
      fullName
      email
      subject
      body
      status
      contentType
      createdAt
      pageSlug
      parent {
      id
      }
    }
  }
`;

interface Comment {
  id: string;
  fullName: string;
  email: string;
  subject: string;
  body: string;
  status: string;
  contentType: string;
  createdAt: string;
  pageSlug: string;
}

interface CommentsListResponse {
  comments: Comment[];
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const graphql = new GraphQLClient(GRAPHQL_URL);
    const data = await graphql.request<CommentsListResponse>(GET_ALL_COMMENTS);
    res.status(200).json({ comments: data.comments });
  } catch (error) {
    console.error("GraphQL error:", error);
    res.status(500).json({ error: "Failed to fetch comments" });
  }
}
