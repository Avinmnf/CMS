// pages/api/logout.ts
import { NextApiRequest, NextApiResponse } from "next";
import { serialize } from "cookie";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).end();

  // Clear the cookie by setting an expired one
  res.setHeader(
    "Set-Cookie",
    serialize("cms_token", "", {
      httpOnly: true,
      path: "/",
      expires: new Date(0), // Expire the cookie immediately
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    })
  );

  return res.status(200).json({ message: "Logged out successfully" });
}
