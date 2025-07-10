import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const graphqlRes = await fetch(process.env.KEYSTONE_GRAPHQL_API_URL || 'http://localhost:3000/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          query {
            pageViews {
              url
            }
          }
        `,
      }),
    });

    const json = await graphqlRes.json();

    if (!json.data || !json.data.pageViews) {
      return res.status(500).json({ error: 'No data received from GraphQL', details: json });
    }

    const pageViews: { url: string }[] = json.data.pageViews;

    // group by url
    const counts: Record<string, number> = {};
    pageViews.forEach((pv) => {
      counts[pv.url] = (counts[pv.url] || 0) + 1;
    });

    const result = Object.entries(counts).map(([url, count]) => ({ url, count }));

    res.status(200).json({ views: result });
  } catch (error: unknown) {
    // تبدیل error به نوع Error برای دسترسی به message
    if (error instanceof Error) {
      console.error('API error:', error.message);
      res.status(500).json({ error: 'Internal server error', details: error.message });
    } else {
      console.error('Unknown error:', error);
      res.status(500).json({ error: 'Unknown error occurred', details: String(error) });
    }
  }
}
