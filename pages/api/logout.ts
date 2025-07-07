import { NextApiRequest, NextApiResponse } from 'next';
const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}

// Now TS knows graphqlUrl is a string (not undefined)
const graphqlUrl: string = GRAPHQL_URL;
export default async function logoutHandler(req: NextApiRequest, res: NextApiResponse) {
  const cookieHeader = req.headers.cookie || '';
  const token = cookieHeader
    .split('; ')
    .find((c) => c.startsWith('keystonejs-session=')) || '';

  try {
    const response = await fetch(graphqlUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: token,
      },
      body: JSON.stringify({
        query: `
          mutation {
            endSession
          }
        `,
      }),
    });

    const result = await response.json();
    console.log('🔄 Logout response from Keystone:', result);

    if (result?.data?.endSession === true) {
      // موفق بود
      res.setHeader('Set-Cookie', 'keystonejs-session=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly');
      res.writeHead(302, { Location: '/login' });
      res.end();
    } else {
      res.status(400).json({ message: 'خروج انجام نشد', result });
    }
  } catch (error) {
    console.error('❌ error calling endSession:', error);
    res.status(500).json({ message: 'خطا در ارتباط با Keystone', error });
  }
}