import { GetServerSidePropsContext } from 'next';

export function getTokenFromCookies(context: GetServerSidePropsContext): string | null {
  const cookie = context.req.headers.cookie || '';
  const match = cookie.match(/keystonejs-session=([^;]+)/);
  return match ? match[1] : null;
}