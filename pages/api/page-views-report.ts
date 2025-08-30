// pages/api/page-views-report.ts
import { NextApiRequest, NextApiResponse } from 'next';
const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const gqlRes = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          query {
            pageViews {
              url
              title
            }
          }
        `,
      }),
    });

    const json = await gqlRes.json();
    const views = json.data.pageViews;

    const viewCounts: Record<string, { count: number; title: string }> = {};

    views.forEach((view: { url: string; title: string }) => {
      const key = view.url;
      if (!viewCounts[key]) {
        viewCounts[key] = {
          count: 1,
          title: view.title || '',
        };
      } else {
        viewCounts[key].count++;
      }
    });

    return res.status(200).json(viewCounts);
  } catch (err) {
    return res.status(500).json({ error: 'خطا در دریافت بازدیدها', details: err });
  }
}
