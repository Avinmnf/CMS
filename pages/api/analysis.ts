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
      const { url, status, resultData, performance, accessibility, bestPractices, seo } = req.body;
      if (!url) return res.status(400).json({ success: false, error: "url الزامی است" });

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
      const { analysisId, status, resultData, performance, accessibility, bestPractices, seo } = req.body;
      if (!analysisId) return res.status(400).json({ success: false, error: "analysisId الزامی است" });

      const mutation = `
        mutation UpdateAnalysis($id: ID!, $data: AnalysisUpdateInput!) {
          updateAnalysis(where: { id: $id }, data: $data) {
            id url status performance accessibility bestPractices seo result updatedAt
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
    if (req.method === "DELETE") {
      const { analysisId } = req.query;
      if (!analysisId) return res.status(400).json({ success: false, error: "analysisId الزامی است" });

      const mutation = `
        mutation DeleteAnalysis($where: AnalysisWhereUniqueInput!) {
          deleteAnalysis(where: $where) { id }
        }
      `;
      const gqlRes = await fetch(GRAPHQL_URL!, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ query: mutation, variables: { where: { id: analysisId } } }),
      });

      const result = await gqlRes.json();
      if (result.errors) return res.status(500).json({ success: false, error: result.errors });
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: "Server error", details: err?.message || err });
  }
}
