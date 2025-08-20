import { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
if (!GRAPHQL_URL) throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');

// Helper برای escape کردن رشته‌ها
const escapeGQL = (str?: string) =>
  str?.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');

export default async function seoHandler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

  try {
    switch (method) {
      case 'GET': {
        const response = await fetch(GRAPHQL_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `
              query {
                siteSEOs {
                  id
                  metaTitle
                  metaDescription
                  faviconUrl
                  iconUrl
                }
              }
            `,
          }),
        });

        const data = await response.json();
        return res.status(200).json({ seo: data.data.siteSEOs?.[0] ?? null });
      }

      case 'POST': {
        const { metaTitle, metaDescription, faviconUrl, iconUrl } = req.body;
        const response = await fetch(GRAPHQL_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `
              mutation CreateSEO($metaTitle: String, $metaDescription: String, $faviconUrl: String, $iconUrl: String) {
                createSiteSEO(data: {
                  metaTitle: $metaTitle,
                  metaDescription: $metaDescription,
                  faviconUrl: $faviconUrl,
                  iconUrl: $iconUrl
                }) {
                  id
                  metaTitle
                  metaDescription
                  faviconUrl
                  iconUrl
                }
              }
            `,
            variables: {
              metaTitle: escapeGQL(metaTitle),
              metaDescription: escapeGQL(metaDescription),
              faviconUrl: escapeGQL(faviconUrl),
              iconUrl: escapeGQL(iconUrl),
            },
          }),
        });

        const data = await response.json();
        if (!data.data.createSiteSEO)
          return res.status(400).json({ message: 'خطا در ایجاد تنظیمات سئو' });

        return res.status(201).json(data.data.createSiteSEO);
      }

      case 'PATCH': {
        const { id, metaTitle, metaDescription, faviconUrl, iconUrl } = req.body;
        const response = await fetch(GRAPHQL_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `
              mutation UpdateSEO($id: ID!, $metaTitle: String, $metaDescription: String, $faviconUrl: String, $iconUrl: String) {
                updateSiteSEO(
                  where: { id: $id }
                  data: {
                    metaTitle: $metaTitle,
                    metaDescription: $metaDescription,
                    faviconUrl: $faviconUrl,
                    iconUrl: $iconUrl
                  }
                ) {
                  id
                  metaTitle
                  metaDescription
                  faviconUrl
                  iconUrl
                }
              }
            `,
            variables: {
              id,
              metaTitle: escapeGQL(metaTitle),
              metaDescription: escapeGQL(metaDescription),
              faviconUrl: escapeGQL(faviconUrl),
              iconUrl: escapeGQL(iconUrl),
            },
          }),
        });

        const data = await response.json();
        if (!data.data.updateSiteSEO)
          return res.status(400).json({ message: 'خطا در ویرایش تنظیمات سئو' });

        return res.status(200).json(data.data.updateSiteSEO);
      }

      case 'DELETE': {
        const { id } = req.query;
        const response = await fetch(GRAPHQL_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `
              mutation DeleteSEO($id: ID!) {
                deleteSiteSEO(where: { id: $id }) {
                  id
                }
              }
            `,
            variables: { id },
          }),
        });

        const data = await response.json();
        if (!data.data.deleteSiteSEO)
          return res.status(400).json({ message: 'خطا در حذف تنظیمات سئو' });

        return res.status(200).json({ message: 'تنظیمات سئو حذف شد' });
      }

      default:
        return res.status(405).json({ message: 'متد مجاز نیست' });
    }
  } catch (error) {
    return res.status(500).json({ message: 'خطای سرور', error });
  }
}
