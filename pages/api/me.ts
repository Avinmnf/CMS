// pages/api/me.ts
import { NextApiRequest, NextApiResponse } from "next";
import jwt from "jsonwebtoken";
import { parse } from "cookie";

const AUTH_SECRET = process.env.AUTH_SECRET || "this-is-a-secure-secret";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const cookies = parse(req.headers.cookie || "");
    const token = cookies.cms_token;
    console.log(cookies);
    if (!token) {
      return res.status(401).json({ user: null, error: "No token found" });
    }

    const decoded = jwt.verify(token, AUTH_SECRET) as {
      id: string;
      name: string;
      email: string;
      role:string;
    };

    return res.status(200).json({ user: decoded , token });
  } catch (error: unknown) {
    console.error("ME route error:", error);

    if (error instanceof Error) {
      return res.status(401).json({ user: null, error: error.message });
    }

    return res.status(401).json({ user: null, error: "Unknown error occurred" });
  }
}
