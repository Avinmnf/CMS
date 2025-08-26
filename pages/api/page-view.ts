// pages/api/page-views.ts
import type { NextApiRequest, NextApiResponse } from 'next';
const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const query = `
      query {
        pageViews {
          url
        }
      }
    `;

    const graphqlRes = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });

    const json = await graphqlRes.json();
    if (!json.data?.pageViews) {
      return res.status(500).json({ error: 'No data from GraphQL' });
    }

    const counts: Record<string, number> = {};
    json.data.pageViews.forEach((pv: { url: string }) => {
      counts[pv.url] = (counts[pv.url] || 0) + 1;
    });

    const result = Object.entries(counts).map(([url, count]) => ({ url, count }));

    res.status(200).json({ views: result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
}
