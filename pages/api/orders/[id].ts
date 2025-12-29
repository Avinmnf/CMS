import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { id } = req.query;
    if (!id || typeof id !== "string") {
      return res.status(400).json({ error: "Order ID is required" });
    }

    if (req.method === "PUT") {
      const { status } = req.body;
      if (!status) {
        return res.status(400).json({ error: "Status is required" });
      }

      const mutation = `
        mutation UpdateOrderStatus($id: ID!, $data: OrderUpdateInput!) {
          updateOrder(where: { id: $id }, data: $data) {
            id
            status
          }
        }
      `;

      const variables = { id, data: { status } };

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-apollo-operation-name": "UpdateOrderStatus",
        },
        body: JSON.stringify({ query: mutation, variables }),
      });

      const result = await response.json();

      if (result.errors) {
        console.error("GraphQL errors:", result.errors);
        return res.status(400).json({ error: result.errors });
      }

      return res
        .status(200)
        .json({ success: true, order: result.data.updateOrder });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("Update Order API Error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
