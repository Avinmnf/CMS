// pages/api/track-page-view.ts
import { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}
const graphqlUrl: string = GRAPHQL_URL;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const { url, title } = req.body;

  if (!url) return res.status(400).json({ error: 'Missing page url' });

  try {
    const response = await fetch(graphqlUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          mutation CreatePageView($url: String!, $title: String) {
            createPageView(data: { url: $url, title: $title }) {
              id
            }
          }
        `,
        variables: { url, title },
      }),
    });

    const json = await response.json();

    if (json.errors) {
      console.error(json.errors);
      return res.status(500).json({ error: 'خطا در ایجاد رکورد بازدید صفحه' });
    }

    return res.status(200).json({ message: 'بازدید صفحه ثبت شد' });
  } catch (err) {
    return res.status(500).json({ error: 'خطای سرور', details: err });
  }
}
