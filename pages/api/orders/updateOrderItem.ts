import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    if (req.method !== "PUT") {
      return res.status(405).json({ error: "Method not allowed" });
    }

    const { itemId, adminStatus, completionTime } = req.body;
    if (!itemId) return res.status(400).json({ error: "Missing itemId" });

    const gqlMutation = `
      mutation UpdateOrderItem($itemId: ID!, $data: OrderItemUpdateInput!) {
        updateOrderItem(where: { id: $itemId }, data: $data) {
          id
          adminStatus
          completionTime
        }
      }
    `;

    const variables = {
      itemId,
      data: {
        ...(adminStatus && { adminStatus }),
        ...(completionTime && { completionTime }),
      },
    };

    const response = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: gqlMutation, variables }),
    });

    const data = await response.json();
    if (data.errors) return res.status(400).json({ error: data.errors });

    return res.status(200).json({ item: data.data.updateOrderItem });
  } catch (err) {
    console.error("UpdateOrderItem API Error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
