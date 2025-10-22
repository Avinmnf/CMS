const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

interface SendUserAdminStatusSmsParams {
  userId: string;
  userPhone: string;
  variables?: Record<string, any>;
  statusValue?: string; // e.g. "approved", "rejected", "in_progress"
}

/**
 * Send an SMS notification to the user when an admin changes their status.
 * Status will be sent in Persian.
 */
export async function sendUserAdminStatusSms({
  userId,
  userPhone,
  variables = {},
  statusValue,
}: SendUserAdminStatusSmsParams) {
  try {
    if (statusValue === "pending") {
      console.log("[USER SMS] Status is pending, SMS will not be sent.");
      return null;
    }

    // Map statusValue to Persian
    const persianStatusMap: Record<string, string> = {
      cancelled: "رد شده",
      in_progress: "در حال انجام",
      completed: "تکمیل شده",
    };

    const statusPersian = statusValue
      ? persianStatusMap[statusValue] || statusValue
      : "";

    // 1️⃣ Fetch the SmsEvent for admin_status_change
    const smsEventQuery = `
      query {
        smsEvents(where: { value: { equals: "admin_status_change" }, isActive: { equals: true } }) {
          id
          label
          patternCode
          variables
          value
        }
      }
    `;

    const eventRes = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: smsEventQuery }),
      cache: "no-store",
    });

    const eventData = await eventRes.json();
    const event = eventData?.data?.smsEvents?.[0];

    if (!event) {
      console.warn(
        "[USER SMS] ⚠️ No active SmsEvent found for admin_status_change"
      );
      return null;
    }

    const patternCode = event.patternCode;

    // Merge user-provided variables + Persian status
    const mergedVars = { ...variables, status: statusPersian };

    // 2️⃣ Send the SMS to the user
    const smsPayload = {
      op: "pattern",
      user: process.env.FARAZSMS_USER || "",
      pass: process.env.FARAZSMS_PASS || "",
      fromNum: process.env.FARAZSMS_FROM || "",
      toNum: userPhone,
      patternCode,
      inputData: [mergedVars],
    };

    console.log("[USER SMS] Sending admin_status_change SMS to", userPhone);

    const smsRes = await fetch("http://ippanel.com/api/select", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(smsPayload),
      cache: "no-store",
    });

    const smsText = await smsRes.text();
    console.log(`[USER SMS] Sent to ${userPhone}:`, smsText);

    // 3️⃣ Log the result in SmsLog
    const logMutation = `
      mutation CreateSmsLog($data: SmsLogCreateInput!) {
        createSmsLog(data: $data) {
          id
          eventType
          sentAt
        }
      }
    `;

    const logVars = {
      data: {
        user: { connect: { id: userId } },
        event: { connect: { id: event.id } },
        eventType: "admin_status_change",
        message: smsText,
        statusValue: statusPersian, // ✅ Send Farsi status
      },
    };

    const logRes = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: logMutation, variables: logVars }),
      cache: "no-store",
    });

    const logData = await logRes.json();
    console.log("[USER SMS] Log created:", logData?.data?.createSmsLog);

    return { sms: smsText, log: logData?.data?.createSmsLog };
  } catch (err) {
    console.error("[USER SMS] ❌ Error sending admin_status_change SMS:", err);
    return null;
  }
}
