import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_ENDPOINT =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/admin/api";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { data: couponData } = req.body;
  if (!couponData) return res.status(400).json({ error: "Missing coupon data" });

  try {
    const mutation = `
      mutation ($data: CouponCreateInput!) {
        createCoupon(data: $data) {
          id
          title
          code
          discountPercentage
          minTotal
          maxDiscount
          active
        }
      }
    `;

    const response = await fetch(GRAPHQL_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: mutation, variables: { data: couponData } }),
    });

    const json = await response.json();
    console.log("GraphQL response:", JSON.stringify(json, null, 2));

    if (json.errors) {
      return res.status(500).json({ error: json.errors[0].message });
    }

    res.status(200).json({ coupon: json.data?.createCoupon });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create coupon" });
  }
}
