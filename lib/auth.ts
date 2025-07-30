import cookie from "cookie";
const AUTH_SECRET = process.env.AUTH_SECRET || "this-is-a-secure-secret";

export function getTokenFromCookies(req: any) {
  const cookies = req.headers.cookie;
  if (!cookies) return null;

  const parsedCookies = cookie.parse(cookies);
  return parsedCookies.cms_token || null;
}
