import type { NextApiRequest, NextApiResponse } from "next";
import { sendUserAdminStatusSms } from "./sendUserAdminStatusSms";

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
    console.log("Incoming update:", req.body);
    // 🟩 1. Your existing logic stays completely untouched below
    if (adminStatus === "completed" && !completionReport) {
      return res.status(400).json({
        error: "قبل از تکمیل، گزارش انجام کار را وارد کنید.",
      });
    }

    // Fetch order item (for deadlines + user info)
    const fetchQuery = `
      query GetOrderItem($itemId: ID!) {
        orderItem(where: { id: $itemId }) {
          id
          vipDeadline
          order {
            id
            user {
              id
              name
              phone
            }
          }
        }
      }
    `;
    const fetchRes = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: fetchQuery, variables: { itemId } }),
    });
    const fetchData = await fetchRes.json();
    const existingItem = fetchData.data?.orderItem;
console.log("Fetched orderItem:", fetchData);

    if (!existingItem)
      return res.status(404).json({ error: "OrderItem not found" });

    if (existingItem.vipDeadline && deadline) {
      return res.status(403).json({
        error:
          "Cannot update deadline because this order item has a VIP deadline",
      });
    }

    const dataPayload: Record<string, any> = {};
    if (adminStatus) dataPayload.adminStatus = adminStatus;
    if (completionTime) dataPayload.completionTime = completionTime;
    if (completionReport) dataPayload.completionReport = completionReport;

    if (existingItem.vipDeadline) {
      dataPayload.deadline = existingItem.vipDeadline;
    } else if (deadline) {
      dataPayload.deadline = deadline;
    }

    if (adminStatus === "in_progress") {
      dataPayload.startTime = startTime || new Date().toISOString();
    } else if (startTime) {
      dataPayload.startTime = startTime;
    }

    if (dataPayload.deadline || completionTime) {
      const now = new Date();
      const compTime = completionTime ? new Date(completionTime) : null;
      const dl = dataPayload.deadline ? new Date(dataPayload.deadline) : null;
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
          vipDeadline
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

    const updatedItem = data.data?.updateOrderItem;

    // 🟦 2. NEW: Send SMS after successful update
    const user = existingItem.order?.user;
    const orderCode = existingItem.order?.code;

    if (user?.phone && user?.id && adminStatus) {
      try {
        await sendUserAdminStatusSms({
          userId: user.id,
          userPhone: user.phone,
          statusValue: adminStatus,
          variables: {
            name: user.name,
            order_code: orderCode,
            status: adminStatus,
          },
        });
      } catch (smsErr) {
        console.error("SMS sending failed:", smsErr);
        // Don’t interrupt response if SMS fails
      }
    }

    // 🟩 3. Return response as before
    return res.status(200).json({ item: updatedItem });
  } catch (err) {
    console.error("UpdateOrderItem API Error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
