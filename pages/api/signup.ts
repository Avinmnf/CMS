import { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function signup(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") return res.status(405).end();

  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "اطلاعات ناقص است" });
  }

  // 🔷 مرحله اول: بررسی وجود کاربر
  const checkQuery = `
    query ($email: String!) {
      user(where: { email: $email }) {
        id
      }
    }
  `;

  const checkResponse = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: checkQuery,
      variables: { email },
    }),
  });

  const checkResult = await checkResponse.json();

  if (checkResult.data?.user) {
    return res
      .status(400)
      .json({ message: "شما قبلاً ثبت نام کرده‌اید. لطفاً وارد شوید." });
  }

  // 🔷 مرحله دوم: ایجاد کاربر
  const createMutation = `
    mutation ($name: String!, $email: String!, $password: String!) {
      createUser(data: {
        name: $name,
        email: $email,
        password: $password
      }) {
        id
      }
    }
  `;

  const createResponse = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: createMutation,
      variables: { name, email, password },
    }),
  });

  const createResult = await createResponse.json();

  if (createResult.errors) {
    return res.status(400).json({ message: createResult.errors[0].message });
  }

  return res.status(201).json({ message: "ثبت نام موفقیت‌آمیز بود" });
}
