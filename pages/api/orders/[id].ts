import type { NextApiRequest, NextApiResponse } from "next";

const endpoint = process.env.NEXT_PUBLIC_DB_URL || "http://localhost:3000/api/db/orders";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { id } = req.query;

    if (!id || typeof id !== "string") {
      return res.status(400).json({ error: "Order ID is required" });
    }

    if (req.method === "PUT") {
      const { status } = req.body;
      if (!status) return res.status(400).json({ error: "Status is required" });

      const response = await fetch(`${endpoint}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const updatedOrder = await response.json();
      return res.status(200).json({ success: true, order: updatedOrder });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("Update Order API Error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
