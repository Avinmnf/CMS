import { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function login(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).end();

  const { email, password } = req.body;

  const mutation = `
    mutation ($email: String!, $password: String!) {
      authenticateUserWithPassword(email: $email, password: $password) {
        ... on UserAuthenticationWithPasswordSuccess {
          item {
            id
            name
            email
          }
          sessionToken
        }
        ... on UserAuthenticationWithPasswordFailure {
          message
        }
      }
    }
  `;

  const response = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: mutation,
      variables: { email, password },
    }),
  });

  const result = await response.json();

  const data = result.data?.authenticateUserWithPassword;

  if (!data || data.message) {
    return res.status(401).json({ message: data?.message || "نام کاربری یا رمز اشتباه است" });
  }

  return res.status(200).json({ message: "ورود موفق", user: data.item });
}
