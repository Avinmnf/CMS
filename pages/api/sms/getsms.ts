// pages/api/sms-events/index.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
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
      const {
        label,
        value,
        description,
        patternCode,
        variables,
        roleIds,
        isActive,
      } = req.body;

      if (!label || !value || !patternCode)
        return res
          .status(400)
          .json({ error: "Label, value and patternCode are required" });

      // Only connect roles if any are selected
      const rolesToConnect =
        roleIds && roleIds.length ? roleIds.map((id: string) => ({ id })) : undefined;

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
                  ${rolesToConnect ? `roles: { connect: $roleIds }` : ""}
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
            roleIds: rolesToConnect,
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

    // ===== PUT: ویرایش SMS Event =====
    if (req.method === "PUT") {
      const {
        id,
        label,
        value,
        description,
        patternCode,
        variables,
        roleIds,
        isActive,
      } = req.body;

      if (!id) return res.status(400).json({ error: "ID is required" });

      const rolesToSet =
        roleIds && roleIds.length ? roleIds.map((id: string) => ({ id })) : undefined;

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            mutation UpdateSmsEvent(
              $id: ID!,
              $label: String!,
              $value: String!,
              $description: String,
              $patternCode: String!,
              $variables: JSON,
              $roleIds: [RoleWhereUniqueInput!],
              $isActive: Boolean!
            ) {
              updateSmsEvent(
                where: { id: $id },
                data: {
                  label: $label,
                  value: $value,
                  description: $description,
                  patternCode: $patternCode,
                  variables: $variables,
                  isActive: $isActive,
                  ${rolesToSet ? "roles: { set: $roleIds }" : ""}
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
            id,
            label,
            value,
            description: description || "",
            patternCode,
            variables: variables || [],
            roleIds: rolesToSet,
            isActive: isActive ?? true,
          },
        }),
      });

      const data = await response.json();
      if (data.errors) return res.status(400).json({ errors: data.errors });
      return res.status(200).json(data.data.updateSmsEvent);
    }

    // متد نامعتبر
    res.setHeader("Allow", ["GET", "POST", "PUT", "DELETE"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  } catch (error) {
    return res
      .status(500)
      .json({ error: "Something went wrong", details: error });
  }
}
