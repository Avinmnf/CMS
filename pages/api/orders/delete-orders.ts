// pages/api/orders/delete-all-orders.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // 1️⃣ Fetch all order IDs
    const fetchQuery = `
      query {
        orders {
          id
        }
      }
    `;
    const fetchRes = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: fetchQuery }),
    });
    const fetchData = await fetchRes.json();
    const orderIds = fetchData.data?.orders?.map((o: any) => o.id) || [];

    if (orderIds.length === 0) {
      return res.json({ message: "No orders to delete" });
    }

    // 2️⃣ Delete each order individually
    const deleteMutation = `
      mutation Delete($id: ID!) {
        deleteOrder(where: { id: $id }) {
          id
        }
      }
    `;

    const deletedIds: string[] = [];
    for (const id of orderIds) {
      const deleteRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: deleteMutation, variables: { id } }),
      });
      const deleteData = await deleteRes.json();
      if (deleteData.data?.deleteOrder?.id) {
        deletedIds.push(deleteData.data.deleteOrder.id);
      }
    }

    return res.json({
      message: `Deleted ${deletedIds.length} orders`,
      deletedIds,
    });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ error: error.message || "Failed to delete orders" });
  }
}
