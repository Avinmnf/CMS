// /pages/api/seo.ts
import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method Not Allowed' });

  const { id, metaTitle, metaDescription, faviconUrl, iconUrl } = req.body;

  // Escape strings
  const escapeGQL = (str: string) => str?.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');

  const mutation = id
    ? `
      mutation {
        updateSiteSEO(
          where: { id: "${id}" }
          data: {
            metaTitle: "${escapeGQL(metaTitle)}",
            metaDescription: "${escapeGQL(metaDescription)}",
            faviconUrl: "${escapeGQL(faviconUrl)}",
            iconUrl: "${escapeGQL(iconUrl)}"
          }
        ) { id }
      }
    `
    : `
      mutation {
        createSiteSEO(data: {
          metaTitle: "${escapeGQL(metaTitle)}",
          metaDescription: "${escapeGQL(metaDescription)}",
          faviconUrl: "${escapeGQL(faviconUrl)}",
          iconUrl: "${escapeGQL(iconUrl)}"
        }) { id }
      }
    `;

  try {
    const response = await fetch("http://localhost:3000/api/graphql", {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: mutation }),
    });

    const data = await response.json();

    if (data.errors) {
      return res.status(500).json({ message: 'GraphQL Error', errors: data.errors });
    }

    return res.status(200).json({
      message: 'SEO settings saved',
      seo: id ? data.data.updateSiteSEO : data.data.createSiteSEO,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server Error' });
  }
}
