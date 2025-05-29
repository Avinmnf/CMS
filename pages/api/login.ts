import { NextApiRequest, NextApiResponse } from 'next';

export default async function loginHandler(req: NextApiRequest, res: NextApiResponse) {
  const { email, password } = req.body;

  try {
    const keystoneRes = await fetch('http://localhost:3000/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          mutation Login($email: String!, $password: String!) {
            authenticateUserWithPassword(email: $email, password: $password) {
              __typename
              ... on UserAuthenticationWithPasswordSuccess {
                sessionToken
                item {
                  id
                  name
                  email
                }
              }
              ... on UserAuthenticationWithPasswordFailure {
                message
              }
            }
          }
        `,
        variables: { email, password },
      }),
    });

    const json = await keystoneRes.json();
    const result = json.data?.authenticateUserWithPassword;

    if (result.__typename === 'UserAuthenticationWithPasswordFailure') {
      return res.status(401).json({ message: result.message });
    }

    const sessionToken = result.sessionToken;
    if (!sessionToken) {
      return res.status(401).json({ message: 'ورود نامعتبر بود' });
    }
    res.setHeader('Set-Cookie', `keystonejs-session=${sessionToken}; Path=/; HttpOnly`);
    return res.status(200).json({ user: result.item });
  } catch (error) {
    return res.status(500).json({ message: 'خطای سرور', error });
  }
}