import { NextApiRequest, NextApiResponse } from 'next';

export default async function logoutHandler(req: NextApiRequest, res: NextApiResponse) {
  const cookieHeader = req.headers.cookie || '';
  const token = cookieHeader
    .split('; ')
    .find((c) => c.startsWith('keystonejs-session=')) || '';

  try {
    const response = await fetch('http://localhost:3000/api/graphql', {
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