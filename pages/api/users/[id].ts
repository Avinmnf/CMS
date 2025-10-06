// pages/api/users/[id].ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_CMS_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  if (!id || Array.isArray(id)) {
    return res.status(400).json({ error: "شناسه کاربر معتبر نیست" });
  }

  try {
    switch (req.method) {
      // دریافت کاربر
      case "GET": {
        const response = await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: `
              query GetUser($id: ID!) {
                user(where: { id: $id }) {
                  id
                  name
                  email
                  gender
                  address
                  birthDate
                  phone
                  imageUrl
                  role { id name }
                  createdAt
                }
              }
            `,
            variables: { id },
          }),
        });

        const text = await response.text();
        const data = JSON.parse(text);

        if (data.errors) return res.status(400).json({ errors: data.errors });
        if (!data.data.user) return res.status(404).json({ error: "کاربری با این شناسه یافت نشد" });

        return res.status(200).json(data.data.user);
      }

      // ویرایش کاربر
      case "PUT": {
        const { name, email, password, gender, address, birthDate, imageUrl,phone, roleId } = req.body;

        const response = await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: `
              mutation UpdateUser($id: ID!, $data: UserUpdateInput!) {
                updateUser(where: { id: $id }, data: $data) {
                  id
                  name
                  email
                  phone
                  role { id name }
                }
              }
            `,
            variables: {
              id,
              data: {
                name,
                email,
                gender,
                address,
                birthDate,
                imageUrl,
                phone,
                role: { connect: { id: roleId } },
                ...(password ? { password } : {}),
              },
            },
          }),
        });

        const result = await response.json();
        if (result.errors) return res.status(400).json({ errors: result.errors });

        return res.status(200).json({ success: true, message: "کاربر با موفقیت ویرایش شد" });
      }

      // حذف کاربر
      case "DELETE": {
        const response = await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: `
              mutation DeleteUser($id: ID!) {
                deleteUser(where: { id: $id }) { id }
              }
            `,
            variables: { id },
          }),
        });

        const result = await response.json();
        if (result.errors) return res.status(400).json({ errors: result.errors });

        return res.status(200).json({ success: true });
      }

      default:
        res.setHeader("Allow", ["GET", "PUT", "DELETE"]);
        return res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: "خطا در پردازش درخواست", details: err.message });
  }
}
