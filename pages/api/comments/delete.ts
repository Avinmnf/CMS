import type { NextApiRequest, NextApiResponse } from "next";
import { GraphQLClient, gql } from "graphql-request";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
const graphql = new GraphQLClient(GRAPHQL_URL);

// Mutation to delete a comment by id
const DELETE_COMMENT = gql`
  mutation DeleteComment($id: ID!) {
    deleteComment(where: { id: $id }) {
      id
    }
  }
`;

// Query to get all comments with their parent ids
const GET_ALL_COMMENTS = gql`
  query GetAllComments {
    comments {
      id
      parent {
        id
      }
    }
  }
`;

interface Comment {
  id: string;
  parent?: { id: string } | null;
}

interface GetAllCommentsResponse {
  comments: Comment[];
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = req.body;

  if (!id) {
    return res.status(400).json({ error: "Missing id" });
  }

  try {
    // Step 1: Fetch all comments with parent ids
    const { comments } = await graphql.request<GetAllCommentsResponse>(
      GET_ALL_COMMENTS
    );

    // Step 2: Build a map from parentId to array of child comments
    const parentToChildrenMap = new Map<string, string[]>();
    comments.forEach((comment) => {
      const parentId = comment.parent?.id;
      if (parentId) {
        if (!parentToChildrenMap.has(parentId)) {
          parentToChildrenMap.set(parentId, []);
        }
        parentToChildrenMap.get(parentId)!.push(comment.id);
      }
    });

    // Step 3: Recursively collect all descendant comment ids of the comment to delete
    const toDeleteIds: Set<string> = new Set();
    function collectDescendants(currentId: string) {
      toDeleteIds.add(currentId);
      const children = parentToChildrenMap.get(currentId) || [];
      children.forEach(collectDescendants);
    }
    collectDescendants(id);

    // Step 4: Delete all collected comments one by one
    for (const deleteId of toDeleteIds) {
      await graphql.request(DELETE_COMMENT, { id: deleteId });
    }

    res.status(200).json({ deletedIds: Array.from(toDeleteIds) });
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null) {
      // Use optional chaining and type assertions safely
      const errObj = error as { response?: { errors?: any }; message?: string };
      console.error(
        "GraphQL error:",
        errObj.response?.errors ?? errObj.message ?? error
      );
    } else {
      console.error("GraphQL error:", error);
    }
    res.status(500).json({ error: "Failed to delete comment and its replies" });
  }
}
