import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';

    const response = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          query {
            permissions {
              id
              name
            }
          }
        `,
      }),
    });

    const json = await response.json();

    if (json.errors) {
      return res.status(400).json({ message: 'خطا در دریافت دسترسی‌ها', errors: json.errors });
    }

    return res.status(200).json(json.data.permissions);
  } catch (err) {
    return res.status(500).json({ message: 'مشکل سمت سرور' });
  }
}