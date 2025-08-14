import { NextApiRequest, NextApiResponse } from 'next';

export default async function menuHandler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}

// Now TS knows graphqlUrl is a string (not undefined)
const graphqlUrl: string = GRAPHQL_URL;
  switch (method) {
    case 'GET':
      // دریافت لیست منوها
      try {
        const response = await fetch(graphqlUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `
              query {
                menus {
                  id
                  title
                }
              }
            `,
          }),
        });

        const data = await response.json();
        return res.status(200).json(data.data.menus);
      } catch (error) {
        return res.status(500).json({ message: 'خطا در دریافت منوها', error });
      }

    case 'POST':
      // ایجاد منوی جدید
      const { title } = req.body;
      try {
        const response = await fetch(graphqlUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `
            mutation CreateMenu($title: String!, $slug: String) {
              createMenu(data: {
                title: $title,
                slug: $slug
              }) {
                id
                title
              }
            }
            `,
            variables: { title },
          }),
        });
        const data = await response.json();
        if (!data.data.createMenu) {
          return res.status(400).json({ message: 'خطا در ایجاد منو' });
        }
        return res.status(201).json(data.data.createMenu);
      } catch (error) {
        return res.status(500).json({ message: 'خطا در ایجاد منو', error });
      }
    case 'PATCH':
      // ویرایش منو
      const { id, title: updatedTitle } = req.body;
      try {
        const response = await fetch(graphqlUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `
              mutation UpdateMenu($id: ID!, $title: String!) {
                updateMenu(id: $id, data: { title: $title }) {
                  id
                  title
                }
              }
            `,
            variables: { id, title: updatedTitle },
          }),
        });
        const data = await response.json();
        if (!data.data.updateMenu) {
          return res.status(400).json({ message: 'خطا در ویرایش منو' });
        }

        return res.status(200).json(data.data.updateMenu);
      } catch (error) {
        return res.status(500).json({ message: 'خطا در ویرایش منو', error });
      }
    case 'DELETE':
      // حذف منو
      const { menuId } = req.query;
      try {
        const response = await fetch(graphqlUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `
              mutation DeleteMenu($id: ID!) {
                deleteMenu(id: $id) {
                  id
                }
              }
            `,
            variables: { id: menuId },
          }),
        });

        const data = await response.json();
        if (!data.data.deleteMenu) {
          return res.status(400).json({ message: 'خطا در حذف منو' });
        }

        return res.status(200).json({ message: 'منو با موفقیت حذف شد' });
      } catch (error) {
        return res.status(500).json({ message: 'خطا در حذف منو', error });
      }

    default:
      res.status(405).json({ message: 'متد مجاز نیست' });
  }
}
