import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_ENDPOINT = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/admin/api";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { couponId, userId } = req.body;
  if (!couponId || !userId) return res.status(400).json({ error: "Missing couponId or userId" });

  try {
    const mutation = `
      mutation ($couponId: ID!, $userId: ID!) {
        updateCoupon(
          where: { id: $couponId }
          data: { users: { connect: [{ id: $userId }] } }
        ) {
          id
          title
        }
      }
    `;
    const response = await fetch(GRAPHQL_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: mutation, variables: { couponId, userId } }),
    });
    const json = await response.json();
    res.status(200).json(json.data.updateCoupon);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to assign coupon" });
  }
}
