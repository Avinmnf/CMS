import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    if (req.method === "PUT") {
      const { orderItemId, adminStatus } = req.body;

      if (!orderItemId || !adminStatus) {
        return res.status(400).json({ error: "orderItemId and adminStatus are required" });
      }

      // 1️⃣ Update the order item
      const updateItemMutation = `
        mutation UpdateOrderItem($id: ID!, $data: OrderItemUpdateInput!) {
          updateOrderItem(where: { id: $id }, data: $data) {
            id
            adminStatus
            order { id status items { id adminStatus } }
          }
        }
      `;
      const variables = { id: orderItemId, data: { adminStatus } };
      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: updateItemMutation, variables }),
      });
      const result = await response.json();
      if (result.errors) return res.status(400).json({ error: result.errors });

      const updatedItem = result.data.updateOrderItem;
      const order = updatedItem.order;

      // 2️⃣ Check if all order items are completed
      const allCompleted = order.items.every((item: any) => item.adminStatus === "completed");

      // 3️⃣ If all completed, update order status
      if (allCompleted && order.status !== "completed") {
        const updateOrderMutation = `
          mutation UpdateOrderStatus($id: ID!, $data: OrderUpdateInput!) {
            updateOrder(where: { id: $id }, data: $data) {
              id
              status
            }
          }
        `;
        await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: updateOrderMutation, variables: { id: order.id, data: { status: "completed" } } }),
        });
      }

      return res.status(200).json({ success: true, updatedItem });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}

