import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const {
    action,
    id,
    title,
    slug,
    seoTitle,
    seoDescription,
    imageUrl,
    imageAlt,
    canonical,
    content,
    isDeleted
  } = req.body;

  try {
    let query = '';

    switch (action) {
      case 'list':
        query = `
          query GetCategories {
            categories {
              id
              title
              seoDescription
              seoTitle
              imageUrl
              createdAt
            }
          }
        `;
        break;

      case 'create':
        query = `
          mutation CreateCategory {
            createCategory(data: {
              title: "${title}",
              slug: "${slug}",
              seoTitle: "${seoTitle}",
              seoDescription: "${seoDescription}",
              imageUrl: "${imageUrl}",
              imageAlt: "${imageAlt}",
              canonical: "${canonical}",
              content: ${JSON.stringify(content)},
              isDeleted: ${isDeleted}
            }) {
              id
              title
            }
          }
        `;
        break;

      case 'update':
        if (!id) return res.status(400).json({ message: 'ID برای ویرایش ضروری است' });
        query = `
          mutation UpdateCategory {
            updateCategory(
              where: { id: "${id}" },
              data: {
                title: "${title}",
                slug: "${slug}",
                seoTitle: "${seoTitle}",
                seoDescription: "${seoDescription}",
                imageUrl: "${imageUrl}",
                imageAlt: "${imageAlt}",
                canonical: "${canonical}",
                content: ${JSON.stringify(content)},
                isDeleted: ${isDeleted}
              }
            ) {
              id
              title
            }
          }
        `;
        break;

      case 'delete':
        if (!id) return res.status(400).json({ message: 'ID برای حذف ضروری است' });
        query = `
          mutation DeleteCategory {
            deleteCategory(where: { id: "${id}" }) {
              id
            }
          }
        `;
        break;

      default:
        return res.status(400).json({ message: 'Action نامعتبر است' });
    }

    const response = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });

    const data = await response.json();

    if (data.errors) {
      return res.status(500).json({ message: 'GraphQL Error', errors: data.errors });
    }

    return res.status(200).json({
      message:
        action === 'create'
          ? 'دسته‌بندی ایجاد شد'
          : action === 'update'
          ? 'دسته‌بندی ویرایش شد'
          : action === 'delete'
          ? 'دسته‌بندی حذف شد'
          : 'لیست دسته‌بندی‌ها',
      categories: action === 'list' ? data.data.categories : undefined,
      category:
        action === 'create'
          ? data.data.createCategory
          : action === 'update'
          ? data.data.updateCategory
          : undefined,
      deletedId: action === 'delete' ? id : undefined,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server Error' });
  }
}
