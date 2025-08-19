import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_ENDPOINT =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/admin/api";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    // Fetch all coupons
    try {
      const query = `
        query {
          coupons {
            id
            title
            code
            description
            discountPercentage
            startDate
            endDate
            maxUses
            active
            message
            product {
              id
              title
            }
            category {
              id
              title
            }
          }
        }
      `;

      const response = await fetch(GRAPHQL_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      const json = await response.json();
      if (json.errors) {
        return res.status(500).json({ error: json.errors[0].message });
      }

      const coupons = json.data.coupons.map((c: any) => ({
        ...c,
        productId: c.product?.id,
        categoryId: c.category?.id,
      }));

      res.status(200).json({ coupons });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to fetch coupons" });
    }
  } else if (req.method === "DELETE") {
    // Delete coupon by ID
  const { id } = req.query;
  if (!id || typeof id !== "string") {
    return res.status(400).json({ error: "Coupon ID is required" });
  }


  try {
    const mutation = `
      mutation ($where: CouponWhereUniqueInput!) {
        deleteCoupon(where: $where) {
          id
        }
      }
    `;

    const response = await fetch(GRAPHQL_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: mutation, variables: { where: { id } } }),
    });


    const json = await response.json();
    if (json.errors) {
      return res.status(500).json({ error: json.errors[0].message });
    }

      res.status(200).json({ deletedId: json.data.deleteCoupon.id });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to delete coupon" });
    }
  } else {
    res.status(405).json({ error: "Method not allowed" });
  }
}
