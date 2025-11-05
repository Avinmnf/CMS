import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) throw new Error("NEXT_PUBLIC_GRAPHQL_URL environment variable is required!");

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.cookies["keystonejs-session"];

  try {
    // ==========================
    // GET → دریافت لیست آنالیزها یا یک آنالیز خاص
    // ==========================
    if (req.method === "GET") {
      const { analysisId } = req.query;

      if (analysisId) {
        const query = `
          query Analysis($where: AnalysisWhereUniqueInput!) {
            analysis(where: $where) {
              id
              url
              name
              phoneNumber
              status
              performance
              accessibility
              bestPractices
              seo
              result
              createdAt
              updatedAt
            }
          }
        `;
        const gqlRes = await fetch(GRAPHQL_URL!, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ query, variables: { where: { id: analysisId } } }),
        });
        const result = await gqlRes.json();
        if (result.errors) return res.status(500).json({ success: false, error: result.errors });
        return res.status(200).json({ success: true, analysis: result.data.analysis });
      }

      // لیست همه آنالیزها
      const queryAll = `
        query {
          analyses(orderBy: { createdAt: desc }) {
            id
            url
            name
            phoneNumber
            status
            performance
            accessibility
            bestPractices
            seo
            createdAt
            updatedAt
          }
        }
      `;
      const gqlRes = await fetch(GRAPHQL_URL!, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ query: queryAll }),
      });
      const result = await gqlRes.json();
      if (result.errors) return res.status(500).json({ success: false, error: result.errors });
      return res.status(200).json({ success: true, data: result.data.analyses });
    }

    // ==========================
    // POST → ایجاد آنالیز جدید
    // ==========================
    if (req.method === "POST") {
      const { url, name, phoneNumber, status, resultData, performance, accessibility, bestPractices, seo } = req.body;
      if (!url || !name || !phoneNumber) return res.status(400).json({ success: false, error: "url، name و phoneNumber الزامی هستند" });

      const mutation = `
        mutation CreateAnalysis($data: AnalysisCreateInput!) {
          createAnalysis(data: $data) { id }
        }
      `;

      const gqlRes = await fetch(GRAPHQL_URL!, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          query: mutation,
          variables: {
            data: {
              url,
              name,
              phoneNumber,
              status: status || "pending",
              result: resultData || {},
              performance,
              accessibility,
              bestPractices,
              seo,
            },
          },
        }),
      });
      const result = await gqlRes.json();
      if (result.errors) return res.status(500).json({ success: false, error: result.errors });
      return res.status(200).json({ success: true, analysisId: result.data.createAnalysis.id });
    }

    // ==========================
    // PUT → بروزرسانی آنالیز
    // ==========================
    if (req.method === "PUT") {
      const { analysisId, name, phoneNumber, status, resultData, performance, accessibility, bestPractices, seo } = req.body;
      if (!analysisId) return res.status(400).json({ success: false, error: "analysisId الزامی است" });

      const mutation = `
        mutation UpdateAnalysis($id: ID!, $data: AnalysisUpdateInput!) {
          updateAnalysis(where: { id: $id }, data: $data) {
            id
            url
            name
            phoneNumber
            status
            performance
            accessibility
            bestPractices
            seo
            result
            updatedAt
          }
        }
      `;

      const gqlRes = await fetch(GRAPHQL_URL!, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          query: mutation,
          variables: {
            id: analysisId,
            data: {
              name,
              phoneNumber,
              status,
              result: resultData,
              performance,
              accessibility,
              bestPractices,
              seo,
            },
          },
        }),
      });

      const result = await gqlRes.json();
      if (result.errors) return res.status(500).json({ success: false, error: result.errors });
      return res.status(200).json({ success: true, analysis: result.data.updateAnalysis });
    }

    // ==========================
    // DELETE → حذف آنالیز
    // ==========================
// ==========================
// DELETE → حذف آنالیز
// ==========================
if (req.method === "DELETE") {
  // بررسی body برای حذف چندتایی یا query برای تک‌تایی
  const ids: string[] = req.body?.ids || (req.query.analysisId ? [req.query.analysisId as string] : []);
  if (!ids || ids.length === 0) return res.status(400).json({ success: false, error: "هیچ analysisId مشخص نشده" });

  try {
    const mutation = `
      mutation DeleteAnalysis($where: AnalysisWhereUniqueInput!) {
        deleteAnalysis(where: $where) { id }
      }
    `;

    // حذف تک به تک از GraphQL (Keystone فقط deleteAnalysis تک‌تایی داره)
    for (const id of ids) {
      const gqlRes = await fetch(GRAPHQL_URL!, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ query: mutation, variables: { where: { id } } }),
      });
      const result = await gqlRes.json();
      if (result.errors) return res.status(500).json({ success: false, error: result.errors });
    }

    return res.status(200).json({ success: true, deletedCount: ids.length });
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ success: false, error: "خطا در حذف تحلیل‌ها", details: err?.message || err });
  }
}

// پایان try اصلی
} catch (err: any) {
  console.error(err);
  return res.status(500).json({ error: "Server error", details: err?.message || err });
}
}
