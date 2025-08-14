import type { NextApiRequest, NextApiResponse } from "next";
import { GraphQLClient, gql } from "graphql-request";
import jwt from "jsonwebtoken";
import { parse } from "cookie";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
const AUTH_SECRET = process.env.AUTH_SECRET || "this-is-a-secure-secret";

const graphql = new GraphQLClient(GRAPHQL_URL);

const CREATE_REPLY = gql`
  mutation CreateReply(
    $fullName: String!
    $email: String!
    $body: String!
    $contentType: String!
    $parentId: ID!
    $status: String!
    $pageSlug: String!
    $subject: String
  ) {
    createComment(
      data: {
        fullName: $fullName
        email: $email
        body: $body
        contentType: $contentType
        status: $status
        parent: { connect: { id: $parentId } }
        pageSlug: $pageSlug
        subject: $subject
      }
    ) {
      id
      fullName
      body
      status
      contentType
      parent {
        id
      }
      pageSlug
      subject
    }
  }
`;

interface CreateReplyResponse {
  createComment: {
    id: string;
    fullName: string;
    body: string;
    status: string;
    contentType: string;
    parent: { id: string };
  };
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });

  // Parse token from cookie
  const cookies = parse(req.headers.cookie || "");
  const token = cookies.cms_token;

  if (!token) {
    return res.status(401).json({ error: "Authentication token missing" });
  }

  let userData: { name: string; email: string; role: string };
  try {
    userData = jwt.verify(token, AUTH_SECRET) as {
      name: string;
      email: string;
      role: string;
    };
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }

  const {
    parentId,
    body,
    subject = "",
    contentType = "post",
    status = "approved",
    pageSlug,
  } = req.body;

  if (!parentId || !body || !contentType || !pageSlug) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  // Optional: Check user role for permission here, example:
  // if (!["admin", "moderator"].includes(userData.role)) {
  //   return res.status(403).json({ error: "Insufficient permissions" });
  // }

  try {
    // Use user data from token for fullName and email - don't trust client input for these!
    const data = await graphql.request<CreateReplyResponse>(CREATE_REPLY, {
      parentId,
      body,
      fullName: userData.name,
      email: userData.email,
      subject,
      contentType,
      status,
      pageSlug,
    });

    res.status(201).json({ reply: data.createComment });
  } catch (error) {
    console.error("GraphQL error:", error);
    res.status(500).json({ error: "Failed to create reply" });
  }
}
