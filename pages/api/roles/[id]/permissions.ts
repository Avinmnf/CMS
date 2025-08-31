import { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";
  
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') return res.status(405).end();

    const { id } = req.query;
    const { permissionIds } = req.body;

    // Get JWT from cookies (or use req.headers.authorization if preferred)
    const token = req.cookies['cms_token'];
    if (!token) {
        return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    const response = await fetch(GRAPHQL_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
            query: `
            mutation UpdateRole($id: ID!, $permissions: [PermissionWhereUniqueInput!]!) {
                updateRole(
                    where: { id: $id },
                    data: { permissions: { set: $permissions } }
                ) {
                    id
                }
            }
            `,
            variables: {
                id,
                permissions: permissionIds.map((pid: string) => ({ id: pid })),
            },
        }),
    });

    const result = await response.json();
    console.log('RESULT:', result);

    if (result.errors) {
        return res.status(500).json({ errors: result.errors });
    }

    res.status(200).json({ success: true });
}
