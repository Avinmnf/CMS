import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // 1️⃣ Fetch all order item IDs
    const fetchQuery = `
      query {
        orderItems {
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
    const orderItemIds = fetchData.data?.orderItems?.map((item: any) => item.id) || [];

    if (orderItemIds.length === 0) {
      return res.json({ message: "No order items to delete" });
    }

    // 2️⃣ Delete each order item individually
    const deleteMutation = `
      mutation Delete($id: ID!) {
        deleteOrderItem(where: { id: $id }) {
          id
        }
      }
    `;

    const deletedIds: string[] = [];
    for (const id of orderItemIds) {
      const deleteRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: deleteMutation, variables: { id } }),
      });
      const deleteData = await deleteRes.json();
      if (deleteData.data?.deleteOrderItem?.id) {
        deletedIds.push(deleteData.data.deleteOrderItem.id);
      }
    }

    return res.json({
      message: `Deleted ${deletedIds.length} order items`,
      deletedIds,
    });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ error: error.message || "Failed to delete order items" });
  }
}
