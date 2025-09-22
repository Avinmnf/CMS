import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "PUT") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      itemId,
      adminStatus,
      completionTime,
      deadline,
      completionReport,
      startTime,
    } = req.body;

    if (!itemId) return res.status(400).json({ error: "Missing itemId" });

    // Enforce completionReport if admin wants to mark as completed
    if (adminStatus === "completed" && !completionReport) {
      return res.status(400).json({
        error: "قبل از تکمیل، گزارش انجام کار را وارد کنید.",
      });
    }

    // Build payload dynamically
    const dataPayload: Record<string, any> = {};

    if (adminStatus) dataPayload.adminStatus = adminStatus;
    if (completionTime) dataPayload.completionTime = completionTime;
    if (deadline) dataPayload.deadline = deadline;
    if (completionReport) dataPayload.completionReport = completionReport;

    // ✅ Automatically set startTime if status is set to in_progress
    if (adminStatus === "in_progress") {
      dataPayload.startTime = startTime || new Date().toISOString();
    } else if (startTime) {
      // Allow manual update if explicitly provided
      dataPayload.startTime = startTime;
    }

    // Compute delayed: if deadline exists and completionTime (or now) > deadline
    if (deadline || completionTime) {
      const now = new Date();
      const compTime = completionTime ? new Date(completionTime) : null;
      const dl = deadline ? new Date(deadline) : null;

      if (dl) {
        dataPayload.delayed = compTime ? compTime > dl : now > dl;
      }
    }

    const gqlMutation = `
      mutation UpdateOrderItem($itemId: ID!, $data: OrderItemUpdateInput!) {
        updateOrderItem(where: { id: $itemId }, data: $data) {
          id
          adminStatus
          completionTime
          deadline
          delayed
          startTime
          completionReport
        }
      }
    `;

    const response = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: gqlMutation,
        variables: { itemId, data: dataPayload },
      }),
    });

    const data = await response.json();

    if (data.errors) {
      console.error("GraphQL errors:", data.errors);
      return res.status(400).json({ error: data.errors });
    }

    return res.status(200).json({ item: data.data.updateOrderItem });
  } catch (err) {
    console.error("UpdateOrderItem API Error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
