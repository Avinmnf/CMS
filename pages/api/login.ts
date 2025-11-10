// pages/api/login.ts
import { NextApiRequest, NextApiResponse } from "next";
import { serialize } from "cookie";
import jwt from "jsonwebtoken";

const AUTH_SECRET = process.env.AUTH_SECRET || "this-is-a-secure-secret";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") return res.status(405).end();

  const { email, password } = req.body;
  const endpoint = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
  const query = `
    mutation Authenticate($email: String!, $password: String!) {
      authenticateUserWithJWT(email: $email, password: $password) {
        token
        user {
          id
          name
          imageUrl
          email
          role{
          id
          name
          }
        }
      }
    }
  `;

  try {
    const cmsRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables: { email, password } }),
    });

    const result = await cmsRes.json();

    if (!result.data?.authenticateUserWithJWT) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const { user } = result.data.authenticateUserWithJWT;

    // Sign your own token
    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role, imageUrl: user.imageUrl },
      AUTH_SECRET,
      { expiresIn: "7d" }
    );

    res.setHeader(
      "Set-Cookie",
      serialize("cms_token", token, {
        httpOnly: true,
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 7 days
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      })
    );

    return res.status(200).json({ user });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ error: "Login failed" });
  }
}
