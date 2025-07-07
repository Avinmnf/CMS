import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}

const graphqlUrl: string = GRAPHQL_URL;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    // ... (کد GET بدون تغییر)
  }

  if (req.method === 'POST') {
    const { id, title, slug, description, seoDescription, imageUrl, attributes, content } = req.body;

    if (!title || !slug) {
      return res.status(400).json({ success: false, error: 'Title and slug are required' });
    }

    try {
      if (id) {
        // --- Update existing category ---
        const updateCategoryMutation = `
          mutation UpdateCategory($id: ID!, $data: ProductCategoryUpdateInput!) {
            updateProductCategory(where: { id: $id }, data: $data) {
              id
              title
            }
          }
        `;

        const updateRes = await fetch(graphqlUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: updateCategoryMutation,
            variables: {
              id,
              data: {
                title,
                slug,
                description,
                seoDescription,
                imageUrl,
                content,
              },
            },
          }),
        });

        const updateJson = await updateRes.json();
        if (updateJson.errors) {
          return res.status(400).json({ success: false, error: updateJson.errors[0].message });
        }

        // --- Update attributes ---
        // به دلیل پیچیدگی این بخش، توصیه می‌کنم اول همه attributes فعلی دسته‌بندی را حذف کنی
        // و بعد attributes جدید را ایجاد کنی (یا هر منطق دلخواه دیگه‌ای)

        // برای مثال ابتدا حذف attributes قبلی:
        // سپس ایجاد مجدد attributes با مقادیر جدید

        // در صورت نیاز من می‌توانم کد کامل این بخش را هم برات بنویسم.

        return res.status(200).json({ success: true, message: 'Category updated successfully' });
      } else {
        // --- Create new category ---
        // (کد ایجاد دسته‌بندی قبلی که داری)
      }
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err instanceof Error ? err.message : 'Unknown server error',
      });
    }
  }

  return res.status(405).json({ success: false, error: 'Method Not Allowed' });
}
