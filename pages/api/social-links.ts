// /pages/api/social-links.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error("Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined");
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { method, body } = req;
    if (!["GET", "POST", "PUT"].includes(method!)) {
      return res.status(405).json({ message: "Method Not Allowed" });
    }

    const runGraphQL = async (query: string, variables: any = {}) => {
      const response = await fetch(GRAPHQL_URL as string, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables }),
      });
      const data = await response.json();
      if (data.errors) throw new Error(data.errors.map((e: any) => e.message).join(", "));
      return data.data;
    };

    switch (method) {
      case "GET": {
        const data = await runGraphQL(`
          query {
            socialLinks {
              id
              instagram
              x
              telegram
              whatsapp
              linkedin
            }
          }
        `);
        return res.status(200).json(data);
      }

      case "POST": {
        const { instagram, x, telegram, whatsapp, linkedin } = body;
        const data = await runGraphQL(
          `
          mutation CreateSocialLink($data: SocialLinkCreateInput!) {
            createSocialLink(data: $data) {
              id
              instagram
              x
              telegram
              whatsapp
              linkedin
            }
          }
        `,
          {
            data: {
              instagram,
              x,
              telegram,
              whatsapp,
              linkedin,
            },
          }
        );
        return res.status(200).json(data);
      }

      case "PUT": {
        const { id, instagram, x, telegram, whatsapp, linkedin } = body;
        if (!id) return res.status(400).json({ message: "ID الزامی است" });

        const data = await runGraphQL(
          `
          mutation UpdateSocialLink($id: ID!, $data: SocialLinkUpdateInput!) {
            updateSocialLink(where: { id: $id }, data: $data) {
              id
              instagram
              x
              telegram
              whatsapp
              linkedin
            }
          }
        `,
          {
            id,
            data: {
              instagram,
              x,
              telegram,
              whatsapp,
              linkedin,
            },
          }
        );
        return res.status(200).json(data);
      }
    }
  } catch (error: any) {
    console.error("Server error:", error);
    return res
      .status(500)
      .json({ message: "Server Error", error: error.message || error });
  }
}
