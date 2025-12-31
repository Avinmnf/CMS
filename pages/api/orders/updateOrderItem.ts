import type { NextApiRequest, NextApiResponse } from "next";
import { sendUserAdminStatusSms } from "./sendUserAdminStatusSms";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

// 🟦 Helper functions for deadline management
function getCurrentDeadline(deadlineString: string | null): string | null {
  if (!deadlineString) return null;
  const parts = deadlineString.split('|');
  return parts[parts.length - 1];
}

function getAllDeadlines(deadlineString: string | null): string[] {
  if (!deadlineString) return [];
  return deadlineString.split('|').filter(d => d.trim() !== '');
}

function createDeadlineString(currentDeadline: string | null, newDeadline: string): string {
  if (!currentDeadline || currentDeadline.trim() === '' || currentDeadline === 'null') {
    // First deadline
    return newDeadline;
  }
  
  const deadlines = getAllDeadlines(currentDeadline);
  const lastDeadline = deadlines[deadlines.length - 1];
  
  // If new deadline is the same as current, no change needed
  if (lastDeadline === newDeadline) {
    return currentDeadline;
  }
  
  // Append new deadline to the chain
  deadlines.push(newDeadline);
  return deadlines.join('|');
}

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
    
    console.log("📥 Incoming update:", req.body);

    if (!itemId) {
      return res.status(400).json({ error: "itemId is required" });
    }

    if (adminStatus === "completed" && !completionReport) {
      return res.status(400).json({
        error: "قبل از تکمیل، گزارش انجام کار را وارد کنید.",
      });
    }

    // 🟦 Fetch with current deadline (CRITICAL: includes deadline field)
    // REMOVED "code" field as it doesn't exist in your GraphQL schema
    const fetchQuery = `
      query GetOrderItem($itemId: ID!) {
        orderItem(where: { id: $itemId }) {
          id
          deadline
          vipDeadline
          delayed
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
    
    console.log("🔍 Fetching order item with ID:", itemId);
    console.log("🔍 GraphQL URL:", GRAPHQL_URL);
    
    const fetchRes = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        query: fetchQuery, 
        variables: { itemId } 
      }),
    });
    
    const fetchData = await fetchRes.json();
    console.log("📋 Raw GraphQL response:", JSON.stringify(fetchData, null, 2));
    
    // FIX: Handle GraphQL errors
    if (fetchData.errors) {
      console.error("❌ GraphQL fetch errors:", fetchData.errors);
      return res.status(400).json({ error: fetchData.errors });
    }
    
    const existingItem = fetchData.data?.orderItem;
    
    console.log("📋 Fetched orderItem:", {
      id: existingItem?.id,
      existingDeadline: existingItem?.deadline,
      vipDeadline: existingItem?.vipDeadline,
      hasOrder: !!existingItem?.order,
      fullData: existingItem
    });

    if (!existingItem) {
      console.error("❌ OrderItem not found for ID:", itemId);
      return res.status(404).json({ error: "OrderItem not found" });
    }

    if (existingItem.vipDeadline && deadline) {
      return res.status(403).json({
        error: "Cannot update deadline because this order item has a VIP deadline",
      });
    }

    const dataPayload: Record<string, any> = {};
    if (adminStatus) dataPayload.adminStatus = adminStatus;
    if (completionTime) dataPayload.completionTime = completionTime;
    if (completionReport) dataPayload.completionReport = completionReport;

    // 🟦 CRITICAL: Smart deadline handling with pipe-separated values
    if (existingItem.vipDeadline) {
      dataPayload.deadline = existingItem.vipDeadline;
    } else if (deadline) {
      // Create the pipe-separated deadline string
      const newDeadlineString = createDeadlineString(existingItem.deadline, deadline);
      dataPayload.deadline = newDeadlineString;
      
      console.log("📅 Deadline tracking:", {
        existing: existingItem.deadline,
        newDeadline: deadline,
        result: newDeadlineString,
        deadlinesList: getAllDeadlines(newDeadlineString),
        totalDeadlines: getAllDeadlines(newDeadlineString).length,
      });
    }

    if (adminStatus === "in_progress") {
      dataPayload.startTime = startTime || new Date().toISOString();
    } else if (startTime) {
      dataPayload.startTime = startTime;
    }

    // 🟦 Update delayed status using the current (last) deadline
    if (dataPayload.deadline || completionTime) {
      const now = new Date();
      const compTime = completionTime ? new Date(completionTime) : null;
      
      // Get the current (most recent) deadline for comparison
      const deadlineString = dataPayload.deadline || existingItem.deadline;
      const currentDeadline = getCurrentDeadline(deadlineString);
      
      console.log("⏰ Delay calculation:", {
        deadlineString,
        currentDeadline,
        completionTime,
        now: now.toISOString()
      });
      
      if (currentDeadline) {
        const dl = new Date(currentDeadline);
        dataPayload.delayed = compTime ? compTime > dl : now > dl;
        console.log("✅ Delayed status:", dataPayload.delayed);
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
    
    console.log("🚀 Sending GraphQL mutation:", {
      itemId,
      dataPayload,
      deadline: dataPayload.deadline
    });
    
    const response = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: gqlMutation,
        variables: { itemId, data: dataPayload },
      }),
    });

    const data = await response.json();
    console.log("📊 Mutation response:", JSON.stringify(data, null, 2));
    
    if (data.errors) {
      console.error("❌ GraphQL mutation errors:", data.errors);
      return res.status(400).json({ error: data.errors });
    }

    const updatedItem = data.data?.updateOrderItem;
    console.log("✅ Updated item:", updatedItem);

    if (!updatedItem) {
      console.error("❌ No updated item returned from mutation");
      return res.status(500).json({ error: "Failed to update item" });
    }

    // 🟦 Send SMS after successful update
    const user = existingItem.order?.user;

    if (user?.phone && user?.id && adminStatus) {
      try {
        // Use order ID instead of code since code field doesn't exist
        await sendUserAdminStatusSms({
          userId: user.id,
          userPhone: user.phone,
          statusValue: adminStatus,
          variables: {
            name: user.name,
            order_code: existingItem.order?.id || "N/A", // Use ID instead
            status: adminStatus,
          },
        });
        console.log("📱 SMS sent successfully");
      } catch (smsErr) {
        console.error("❌ SMS sending failed:", smsErr);
      }
    }

    // 🟦 Return the original structure that frontend expects
    return res.status(200).json({ 
      item: updatedItem,
      // Optional: Return deadline history for debugging
      _debug: {
        deadlineHistory: getAllDeadlines(updatedItem.deadline),
        currentDeadline: getCurrentDeadline(updatedItem.deadline)
      }
    });
  } catch (err) {
    console.error("❌ UpdateOrderItem API Error:", err);
    return res.status(500).json({ 
      error: "Server error", 
      details: err instanceof Error ? err.message : String(err)
    });
  }
}