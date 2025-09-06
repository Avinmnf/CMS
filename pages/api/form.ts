import type { NextApiRequest, NextApiResponse } from "next";

const endpoint =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { fields } = req.body;
  if (!fields || !Array.isArray(fields)) {
    return res.status(400).json({ error: "فیلدها معتبر نیستند" });
  }

  try {
    const results = [];

    for (const f of fields) {
      // رد کردن فیلدهای خالی به جز textarea
      if (!f.label?.trim() && f.type !== "textarea") continue;

      // آماده‌سازی داده‌ها
      const dataInput: Record<string, any> = {};

      if (f.type === "textarea") {
        dataInput.type = "textarea";
        dataInput.content = f.content || "";
        dataInput.label = f.label?.trim() || f.content || "";
      } else {
        if (f.type && ["text", "number", "email"].includes(f.type)) {
          dataInput.type = f.type; // فقط وقتی معتبر بود بفرست
        }
        dataInput.label = f.label?.trim() || "";
      }

      const mutation = `
        mutation CreateFormItem($data: FormItemCreateInput!) {
          createFormItem(data: $data) {
            id
            label
            type
            content
          }
        }
      `;

      const gqlRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables: { data: dataInput } }),
      });

      const result = await gqlRes.json();
      if (result.errors) {
        console.error("GraphQL errors:", result.errors);
        return res.status(500).json({ error: result.errors });
      }

      results.push(result.data.createFormItem);
    }

    if (results.length === 0) {
      return res
        .status(400)
        .json({ error: "هیچ فیلد معتبری برای ارسال وجود ندارد" });
    }

    return res.status(200).json({ success: true, data: results });
  } catch (err) {
    console.error("Server error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
