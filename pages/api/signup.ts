import { NextApiRequest, NextApiResponse } from 'next';
const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}

// Now TS knows graphqlUrl is a string (not undefined)
const graphqlUrl: string = GRAPHQL_URL;


export default async function signupHandler(req: NextApiRequest, res: NextApiResponse) {
  const { name, email, password } = req.body;

  try {
    // مرحله ۱: ایجاد کاربر جدید در Keystone
    const createRes = await fetch(graphqlUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          mutation Signup($name: String!, $email: String!, $password: String!) {
            createUser(data: { name: $name, email: $email, password: $password }) {
              id
              email
            }
          }
        `,
        variables: { name, email, password },
      }),
    });

    const json = await createRes.json();
    if (!json.data?.createUser) {
      return res.status(400).json({ message: 'ساخت کاربر ناموفق بود' });
    }

    // مرحله ۲: لاگین بعد از ثبت‌نام
    const loginRes = await fetch('http://localhost:3000/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!loginRes.ok) {
      return res.status(500).json({ message: 'ثبت‌نام انجام شد، اما ورود ناموفق بود' });
    }

    return res.status(200).json({ message: 'ثبت‌نام و ورود موفق' });
  } catch (error) {
    return res.status(500).json({ message: 'خطا در سرور', error });
  }
}