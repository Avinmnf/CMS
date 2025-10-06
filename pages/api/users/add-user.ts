// pages/api/users/index.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_CMS_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    switch (req.method) {
      case "GET": {
        // دریافت لیست کاربران
        const response = await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: `
              query {
                users {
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
          }),
        });
        const data = await response.json();
        if (data.errors) return res.status(400).json({ errors: data.errors });
        return res.status(200).json(data.data.users);
      }

      case "POST": {
        // ایجاد کاربر جدید
        const { name, email, password, gender, address, birthDate, imageUrl, phone, roleId } = req.body;
        if (!name || !email || !password || !gender || !address || !birthDate || !phone || !roleId) {
          return res.status(400).json({ error: "تمام فیلدها الزامی هستند." });
        }

        const response = await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: `
              mutation CreateUser($data: UserCreateInput!) {
                createUser(data: $data) {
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
            variables: {
              data: {
                name,
                email,
                password, // هش در پروژه واقعی
                gender,
                address,
                birthDate,
                imageUrl,
                phone,
                role: { connect: { id: roleId } },
              },
            },
          }),
        });

        const result = await response.json();
        if (result.errors) return res.status(400).json({ errors: result.errors });
        return res.status(201).json(result.data.createUser);
      }

      case "PUT": {
        // ویرایش کاربر
        const { id, name, email, password, gender, address, birthDate,phone, imageUrl, roleId } = req.body;
        if (!id) return res.status(400).json({ error: "ID الزامی است" });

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
            variables: {
              id,
              data: {
                ...(name && { name }),
                ...(email && { email }),
                ...(password && { password }),
                ...(gender && { gender }),
                ...(address && { address }),
                ...(birthDate && { birthDate }),
                ...(phone && { phone }),
                ...(imageUrl && { imageUrl }),
                ...(roleId && { role: { connect: { id: roleId } } }),
              },
            },
          }),
        });

        const result = await response.json();
        if (result.errors) return res.status(400).json({ errors: result.errors });
        return res.status(200).json(result.data.updateUser);
      }

      case "DELETE": {
        // حذف کاربر
        const { id } = req.body;
        if (!id) return res.status(400).json({ error: "ID الزامی است" });

        const response = await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: `
              mutation DeleteUser($id: ID!) {
                deleteUser(where: { id: $id }) {
                  id
                  name
                }
              }
            `,
            variables: { id },
          }),
        });

        const result = await response.json();
        if (result.errors) return res.status(400).json({ errors: result.errors });
        return res.status(200).json({ message: "کاربر حذف شد", deletedId: id });
      }

      default:
        res.setHeader("Allow", ["GET", "POST", "PUT", "DELETE"]);
        return res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: "خطا در پردازش درخواست", details: err.message });
  }
}
