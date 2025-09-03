import { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') return res.status(405).end();

    const { id } = req.query;
    const { permissionIds } = req.body;

    if (!id) return res.status(400).json({ error: 'Missing role ID' });
    if (!permissionIds || !Array.isArray(permissionIds)) {
        return res.status(400).json({ error: 'permissionIds must be an array' });
    }

    const token = req.cookies['cms_token'];
    if (!token) {
        return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    try {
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
                            permissions { id name }
                        }
                    }
                `,
                variables: {
                    id,
                    permissions: permissionIds.map((pid: string) => ({ id: pid })),
                },
            }),
        });

        if (!response.ok) {
            const text = await response.text();
            console.error('GraphQL fetch failed:', text);
            return res.status(response.status).json({ error: text });
        }

        const result = await response.json();
        console.log('RESULT:', result);

        if (result.errors) {
            return res.status(500).json({ errors: result.errors });
        }

        return res.status(200).json({ success: true, role: result.data.updateRole });
    } catch (err) {
        console.error('Unexpected error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
}
