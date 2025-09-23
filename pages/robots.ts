import { GetServerSideProps } from "next";

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const robots = `
User-agent: *
Allow: /

Sitemap: https://webofen.com/sitemap.xml
`;

  res.setHeader("Content-Type", "text/plain");
  res.write(robots);
  res.end();

  return { props: {} };
};

export default function Robots() {
  return null;
}
