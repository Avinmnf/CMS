import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { orderId } = req.body;
    if (!orderId) return res.status(400).json({ error: "Missing orderId" });

    // 1️⃣ Fetch all order items for this order
    const query = `
      query GetOrderItems($orderId: ID!) {
        order(where: { id: $orderId }) {
          id
          status
          items {
            id
            adminStatus
          }
        }
      }
    `;

    const resp = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables: { orderId } }),
    });

    const data = await resp.json();
    if (data.errors) return res.status(400).json({ error: data.errors });

    const order = data.data.order;
    if (!order) return res.status(404).json({ error: "Order not found" });

    // 2️⃣ Determine new order status
    let newStatus = order.status;
    const allCompleted = order.items.every((item: any) => item.adminStatus === "completed");
    const anyInProgress = order.items.some((item: any) => item.adminStatus === "in_progress");

    if (allCompleted) {
      newStatus = "completed";
    } else if (anyInProgress) {
      newStatus = "processing";
    } else {
      newStatus = "pending"; // optional: fallback if no item is completed or in progress
    }

    // 3️⃣ Update order status if changed
    if (newStatus !== order.status) {
      const mutation = `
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
        body: JSON.stringify({
          query: mutation,
          variables: { id: orderId, data: { status: newStatus } },
        }),
      });
    }

    return res.status(200).json({ success: true, newStatus, allCompleted });
  } catch (err) {
    console.error("CheckAndComplete API Error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
