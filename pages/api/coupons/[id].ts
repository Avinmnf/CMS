import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_ENDPOINT =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/admin/api";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  if (!id || typeof id !== "string") return res.status(400).json({ error: "Coupon ID is required" });

  try {
    if (req.method === "GET") {
      const query = `
        query Coupon($id: ID!) {
          coupon(where: { id: $id }) {
            id
            title
            code
            description
            discountPercentage
            minTotal
            maxDiscount
            startDate
            endDate
            maxUses
            active
            message
            product { id title }
            category { id title }
          }
        }
      `;

      const response = await fetch(GRAPHQL_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { id } }),
      });

      const json = await response.json();
      if (json.errors) return res.status(500).json({ error: json.errors[0].message });

      return res.status(200).json({ coupon: json.data.coupon });
    }

    if (req.method === "PUT") {
      const {
        title,
        code,
        description,
        discountPercentage,
        startDate,
        endDate,
        maxUses,
        active,
        message,
        productId,
        categoryId,
        minTotal,
        maxDiscount,
      } = req.body;

      const mutation = `
        mutation UpdateCoupon($id: ID!, $data: CouponUpdateInput!) {
          updateCoupon(where: { id: $id }, data: $data) {
            id
            title
            code
            minTotal
            maxDiscount
          }
        }
      `;

      const variables = {
        id,
        data: {
          title,
          code,
          description,
          discountPercentage: discountPercentage ? Number(discountPercentage) : null,
          startDate: startDate ? new Date(startDate).toISOString() : null,
          endDate: endDate ? new Date(endDate).toISOString() : null,
          maxUses: maxUses ? Number(maxUses) : null,
          active,
          message,
          minTotal: minTotal ? Number(minTotal) : null,
          maxDiscount: maxDiscount ? Number(maxDiscount) : null,
          product: productId ? { connect: { id: productId } } : undefined,
          category: categoryId ? { connect: { id: categoryId } } : undefined,
        },
      };

      const response = await fetch(GRAPHQL_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables }),
      });

      const json = await response.json();
      if (json.errors) return res.status(500).json({ error: json.errors[0].message });

      return res.status(200).json({ coupon: json.data.updateCoupon });
    }

    res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
}
