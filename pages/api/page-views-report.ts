import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const keystoneUrl = process.env.NEXT_PUBLIC_KEYSTONE_API_URL || "http://localhost:3000/api/graphql";

  if (req.method === "GET") {
    try {
      const response = await fetch(keystoneUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            query {
              pageViews {
                id
                url
                title
                viewedAt
              }
            }
          `,
        }),
      });

      const data = await response.json();
      res.status(200).json(data.data.pageViews);
    } catch (error) {
      res.status(500).json({ error: "خطا در دریافت بازدیدها" });
    }
  }

  if (req.method === "DELETE") {
    try {
      const { id } = req.body; // ✅ حالا با id

      const response = await fetch(keystoneUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            mutation DeletePageView($where: PageViewWhereUniqueInput!) {
              deletePageView(where: $where) {
                id
                url
              }
            }
          `,
          variables: { where: { id } },
        }),
      });

      const data = await response.json();
      res.status(200).json(data.data.deletePageView);
    } catch (error) {
      res.status(500).json({ error: "خطا در حذف بازدید" });
    }
  }
}
