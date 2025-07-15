import { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL as string;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') return res.status(405).end();

    const { id } = req.query;
    const { permissionIds } = req.body;
    const token = req.cookies['keystonejs-session'];

    const response = await fetch(GRAPHQL_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Cookie: `keystonejs-session=${token}`,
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