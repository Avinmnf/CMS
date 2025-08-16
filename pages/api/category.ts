import { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}

// Now TS knows graphqlUrl is a string (not undefined)
const graphqlUrl: string = GRAPHQL_URL;
export default async function categoryHandler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;


  switch (method) {
    case 'GET':
      // دریافت لیست کاتگوری‌ها
      try {
        const response = await fetch(graphqlUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `
              query {
                allCategories {
                  id
                  name
                  description
                  isActive
                }
              }
            `,
          }),
        });

        const data = await response.json();
        return res.status(200).json(data.data.allCategories);
      } catch (error) {
        return res.status(500).json({ message: 'خطا در دریافت کتگوری ها', error });
      }

    case 'POST':
      // ایجاد کاتگوری جدید
      const { name, description, isActive } = req.body;
      try {
        const response = await fetch(graphqlUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `
              mutation CreateCategory($name: String!, $description: String, $isActive: Boolean) {
                createCategory(data: { name: $name, description: $description, isActive: $isActive }) {
                  id
                  name
                }
              }
            `,
            variables: { name, description, isActive },
          }),
        });

        const data = await response.json();
        if (!data.data.createCategory) {
          return res.status(400).json({ message: 'خطا در ایجاد کتگوری' });
        }

        return res.status(201).json(data.data.createCategory);
      } catch (error) {
        return res.status(500).json({ message: 'خطا در ایجاد کتگوری', error });
      }

    case 'PATCH':
      // ویرایش کاتگوری
      const { id, name: updatedName, description: updatedDescription, isActive: updatedIsActive } = req.body;
      try {
        const response = await fetch(graphqlUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `
              mutation UpdateCategory($id: ID!, $name: String!, $description: String, $isActive: Boolean) {
                updateCategory(id: $id, data: { name: $name, description: $description, isActive: $isActive }) {
                  id
                  name
                  description
                  isActive
                }
              }
            `,
            variables: { id, name: updatedName, description: updatedDescription, isActive: updatedIsActive },
          }),
        });

        const data = await response.json();
        if (!data.data.updateCategory) {
          return res.status(400).json({ message: 'خطا در ویرایش کتگوری' });
        }

        return res.status(200).json(data.data.updateCategory);
      } catch (error) {
        return res.status(500).json({ message: 'خطا در ویرایش کتگوری', error });
      }

    case 'DELETE':
      // حذف کاتگوری
      const { categoryId } = req.query;
      try {
        const response = await fetch(graphqlUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `
              mutation DeleteCategory($id: ID!) {
                deleteCategory(id: $id) {
                  id
                }
              }
            `,
            variables: { id: categoryId },
          }),
        });

        const data = await response.json();
        if (!data.data.deleteCategory) {
          return res.status(400).json({ message: 'خطا در حذف کتگوری' });
        }

        return res.status(200).json({ message: 'کتگوری با موفقیت حذف شد' });
      } catch (error) {
        return res.status(500).json({ message: 'خطا در حذف کتگوری', error });
      }

    default:
      res.status(405).json({ message: 'متد مجاز نیست' });
  }
}
