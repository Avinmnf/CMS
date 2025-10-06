import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });

  try {
    const { orderId, customerName } = req.body;

    if (!orderId || !customerName)
      return res.status(400).json({ error: "orderId and customerName are required" });

    // 1️⃣ Find event config
    const eventQuery = `
      query {
        smsEvent(where: { value: "order_created" }) {
          id
          label
          patternCode
          isActive
          roles {
            users {
              id
              name
              phone
            }
          }
        }
      }
    `;
    const eventRes = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: eventQuery }),
    });

    const eventData = await eventRes.json();
    const event = eventData.data?.smsEvent;

    if (!event || !event.isActive)
      return res.status(400).json({ error: "Event not found or inactive" });

    // 2️⃣ Loop through admin users and send SMS via FarazSMS
    const username = process.env.FARAZSMS_USER!;
    const password = process.env.FARAZSMS_PASS!;
    const from = process.env.FARAZSMS_FROM!;

    for (const role of event.roles) {
      for (const user of role.users) {
        if (!user.phone) continue;

        const smsData = {
          op: "pattern",
          user: username,
          pass: password,
          fromNum: from,
          toNum: user.phone,
          patternCode: event.patternCode,
          inputData: [
            { order_id: orderId },
            { name: customerName },
          ],
        };

        const response = await fetch("http://ippanel.com/api/select", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(smsData),
        });

        const text = await response.text();
        console.log(`[SMS] ${user.phone} → ${text}`);
      }
    }

    return res.status(200).json({ success: true, message: "SMS sent to admins" });
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error", details: err.message });
  }
}
