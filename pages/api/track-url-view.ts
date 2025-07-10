import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { itemType, itemId } = req.body;
  if (!itemType || !itemId) return res.status(400).json({ error: 'Missing itemType or itemId' });

  let ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
  if (Array.isArray(ip)) ip = ip[0];
  if (ip === '::1') ip = '127.0.0.1'; // لوکال هاست

  const userAgent = req.headers['user-agent'] || '';

  const mutation = `
    mutation CreatePageView($data: PageViewCreateInput!) {
      createPageView(data: $data) {
        id
      }
    }
  `;

  const variables = {
    data: {
      url: itemId,  // ارسال URL به عنوان شناسه صفحه
      ip,
      userAgent,
    },
  };

  try {
    const graphqlRes = await fetch(process.env.KEYSTONE_GRAPHQL_API_URL || 'http://localhost:3000/api/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: mutation, variables }),
    });

    const json = await graphqlRes.json();
    if (json.errors) throw new Error(JSON.stringify(json.errors));

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error logging view:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
