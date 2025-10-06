// pages/api/sms-events/index.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    // ===== GET: لیست SMS Event ها =====
    if (req.method === "GET") {
      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            query {
              smsEvents {
                id
                label
                value
                description
                patternCode
                variables
                isActive
                roles {
                  id
                  name
                }
              }
            }
          `,
        }),
      });

      const data = await response.json();
      if (data.errors) return res.status(400).json({ errors: data.errors });
      return res.status(200).json(data.data.smsEvents);
    }

    // ===== POST: ایجاد SMS Event جدید =====
    if (req.method === "POST") {
      const { label, value, description, patternCode, variables, roleIds, isActive } = req.body;

      if (!label || !value || !patternCode)
        return res.status(400).json({ error: "Label, value and patternCode are required" });

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            mutation CreateSmsEvent(
              $label: String!,
              $value: String!,
              $description: String,
              $patternCode: String!,
              $variables: JSON,
              $roleIds: [RoleWhereUniqueInput!],
              $isActive: Boolean!
            ) {
              createSmsEvent(
                data: {
                  label: $label
                  value: $value
                  description: $description
                  patternCode: $patternCode
                  variables: $variables
                  isActive: $isActive
                  roles: { connect: $roleIds }
                }
              ) {
                id
                label
                value
                description
                patternCode
                variables
                isActive
                roles {
                  id
                  name
                }
              }
            }
          `,
          variables: {
            label,
            value,
            description: description || "",
            patternCode,
            variables: variables || [],
            roleIds: roleIds?.map((id: string) => ({ id })) || [],
            isActive: isActive ?? true,
          },
        }),
      });

      const data = await response.json();
      if (data.errors) return res.status(400).json({ errors: data.errors });
      return res.status(201).json(data.data.createSmsEvent);
    }

    // ===== DELETE: حذف SMS Event =====
    if (req.method === "DELETE") {
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: "ID is required" });

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            mutation DeleteSmsEvent($id: ID!) {
              deleteSmsEvent(where: { id: $id }) {
                id
                label
              }
            }
          `,
          variables: { id },
        }),
      });

      const data = await response.json();
      if (data.errors) return res.status(400).json({ errors: data.errors });
      return res.status(200).json(data.data.deleteSmsEvent);
    }

    // متد نامعتبر
    res.setHeader("Allow", ["GET", "POST", "DELETE"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  } catch (error) {
    return res.status(500).json({ error: "Something went wrong", details: error });
  }
}
