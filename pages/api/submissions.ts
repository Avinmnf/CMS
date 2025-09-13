// pages/api/submissions.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
if (!GRAPHQL_URL) throw new Error("NEXT_PUBLIC_GRAPHQL_URL is required!");

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "فقط POST مجاز است" });
  }

  const { formId } = req.body;
  if (!formId || typeof formId !== "string") {
    return res.status(400).json({ success: false, error: "شناسه فرم الزامی است" });
  }

  try {
const query = `
  query GetFormSubmissions($formId: ID!) {
    formSubmissions(where: { form: { id: { equals: $formId } } }) {
      id
      data
      form {
        id
        title
      }
    }
  }
`;


    const response = await fetch(GRAPHQL_URL!, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables: { formId } }),
    });

    const text = await response.text();
    let result;
    try {
      result = JSON.parse(text);
    } catch (e) {
      console.error("Response is not valid JSON:", text);
      return res.status(500).json({ success: false, error: "پاسخ GraphQL نامعتبر است" });
    }

    if (result.errors) {
      console.error("GraphQL errors:", result.errors);
      return res.status(500).json({ success: false, error: result.errors.map((e: any) => e.message).join(", ") });
    }

    // آرایه نهایی submissions
    const submissions = (result.data?.formSubmissions || [])
      .map((s: any) => {
        // اگر data موجود نبود، حداقل یک شی خالی برگردان
        return s.data && Object.keys(s.data).length > 0 ? s.data : {};
      });

    return res.status(200).json({ success: true, submissions });
  } catch (err: any) {
    console.error("Server error:", err);
    return res.status(500).json({ success: false, error: err.message || "خطای سرور" });
  }
}
