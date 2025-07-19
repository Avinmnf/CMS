import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.cookies['keystonejs-session'];
  if (!token) {
    return res.status(401).json({ message: 'Authentication token missing' });
  }

  if (req.method === 'POST') {
    // ایجاد نقش جدید با ذخیره دسترسی‌ها
    const { name, imageUrl, permissionIds } = req.body;

    if (!name || typeof name !== 'string') {
      return res.status(400).json({ message: 'Role name is required' });
    }

    // آماده‌سازی permissions به صورت داینامیک
    const permissionsData = Array.isArray(permissionIds) && permissionIds.length > 0
      ? `{ connect: [${permissionIds.map((id: string) => `{ id: "${id}" }`).join(', ')}] }`
      : null;

    // ساخت رشته data برای mutation
    const dataFields = `
      name: $name,
      imageUrl: $imageUrl
      ${permissionsData ? `, permissions: ${permissionsData}` : ''}
    `;

    try {
      const response = await fetch("http://localhost:3000/api/graphql", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `keystonejs-session=${token}`,
        },
        body: JSON.stringify({
          query: `
            mutation CreateRole($name: String!, $imageUrl: String) {
              createRole(data: { ${dataFields} }) {
                id
                name
                imageUrl
                permissions {
                  id
                  name
                }
              }
            }
          `,
          variables: { name, imageUrl },
        }),
      });

      const result = await response.json();

      if (result.errors) {
        console.error('GraphQL Error:', result.errors);
        return res.status(500).json({ message: 'Failed to create role', errors: result.errors });
      }

      return res.status(200).json(result.data.createRole);
    } catch (error) {
      console.error('Network Error:', error);
      return res.status(500).json({ message: 'Something went wrong' });
    }
  } else if (req.method === 'PUT') {
    // ویرایش نقش به همراه دسترسی‌ها
    const { id, name, imageUrl, permissionIds } = req.body;

    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: 'Role id is required for update' });
    }

    if (!name || typeof name !== 'string') {
      return res.status(400).json({ message: 'Role name is required for update' });
    }

    // آماده سازی permissions برای update (set جایگزین می‌کند)
    const permissionsData = Array.isArray(permissionIds)
      ? `{ set: [${permissionIds.map((id: string) => `{ id: "${id}" }`).join(', ')}] }`
      : null;

    const dataFields = `
      name: $name,
      imageUrl: $imageUrl
      ${permissionsData ? `, permissions: ${permissionsData}` : ''}
    `;

    try {
      const response = await fetch("http://localhost:3000/api/graphql", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `keystonejs-session=${token}`,
        },
        body: JSON.stringify({
          query: `
            mutation UpdateRole($id: ID!, $name: String!, $imageUrl: String) {
              updateRole(
                where: { id: $id }, 
                data: { ${dataFields} }
              ) {
                id
                name
                imageUrl
                permissions {
                  id
                  name
                }
              }
            }
          `,
          variables: { id, name, imageUrl },
        }),
      });

      const result = await response.json();

      if (result.errors) {
        console.error('GraphQL Error:', result.errors);
        return res.status(500).json({ message: 'Failed to update role', errors: result.errors });
      }

      return res.status(200).json(result.data.updateRole);
    } catch (error) {
      console.error('Network Error:', error);
      return res.status(500).json({ message: 'Something went wrong' });
    }
  } else {
    return res.status(405).json({ message: 'Method not allowed' });
  }
}
