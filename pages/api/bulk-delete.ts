import type { NextApiRequest, NextApiResponse } from 'next';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
if (!GRAPHQL_URL) throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');
// Now TS knows graphqlUrl is a string (not undefined)
const graphqlUrl: string = GRAPHQL_URL;
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { ids } = req.body;

  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'Missing or invalid ids array' });
  }

  try {
    // Run delete mutation for each product ID sequentially
    for (const id of ids) {
      const deleteProductQuery = `
        mutation DeleteProduct($id: ID!) {
          deleteProduct(where: { id: $id }) {
            id
          }
        }
      `;

      const variables = { id };

      const response = await fetch(graphqlUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: deleteProductQuery, variables }),
      });

      const json = await response.json();

      if (json.errors) {
        console.error(`Failed to delete product ${id}:`, json.errors);
        // Optionally you can stop and return error here or continue deleting others
      }
    }

    return res.status(200).json({ success: true, message: `Deleted ${ids.length} products` });

  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown server error';
    return res.status(500).json({ error: message });
  }
}
