"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AdminLayout from "@/layout/AdminLayout";

interface Role {
  id: string;
  name: string;
}

export default function EditUserForm() {
  const router = useRouter();
  const params = useSearchParams();
  const userId = params.get("id");

  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);

  // 📥 دریافت نقش‌ها
  const fetchRoles = async () => {
    const res = await fetch("http://localhost:3000/api/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `
          query {
            roles {
              id
              name
            }
          }
        `,
      }),
    });
    const result = await res.json();
    setRoles(result.data?.roles || []);
  };

  // 📥 دریافت اطلاعات کاربر
  const fetchUser = async () => {
    const res = await fetch("http://localhost:3000/api/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `
          query GetUser($id: ID!) {
            user(where: { id: $id }) {
              name
              email
              role { id name }
            }
          }
        `,
        variables: { id: userId },
      }),
    });
    const result = await res.json();
    const user = result.data?.user;
    if (user) {
      setFormData({ name: user.name, email: user.email, password: "" });
      setSelectedRoleId(user.role?.id || "");
    }
  };

  useEffect(() => {
    if (!userId) return;
    fetchRoles();
    fetchUser();
  }, [userId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedRoleId || !formData.name || !formData.email) {
      alert("لطفاً همه فیلدها را پر کنید");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("http://localhost:3000/api/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            mutation UpdateUser($id: ID!, $data: UserUpdateInput!) {
              updateUser(where: { id: $id }, data: $data) {
                id
              }
            }
          `,
          variables: {
            id: userId,
            data: {
              name: formData.name,
              email: formData.email,
              ...(formData.password && { password: formData.password }),
              role: { connect: { id: selectedRoleId } },
            },
          },
        }),
      });

      const result = await res.json();

      if (result.errors) {
        alert(`❌ خطا: ${result.errors[0]?.message || "مشکل در ویرایش"}`);
      } else {
        alert("✅ تغییرات ذخیره شد");
        router.push("/users");
      }
    } catch (err) {
      console.error(err);
      alert("❌ خطا در ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-md mx-auto mt-10 p-6 bg-white shadow rounded">
        <h2 className="text-xl font-bold mb-6 text-center">ویرایش کاربر</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            name="name"
            placeholder="نام"
            value={formData.name}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />
          <input
            type="email"
            name="email"
            placeholder="ایمیل"
            value={formData.email}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />
          <input
            type="password"
            name="password"
            placeholder="رمز جدید (اختیاری)"
            value={formData.password}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />

          <select
            value={selectedRoleId}
            onChange={(e) => setSelectedRoleId(e.target.value)}
            className="w-full border p-2 rounded"
          >
            <option value="">-- انتخاب نقش --</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
          >
            {loading ? "در حال ذخیره..." : "ذخیره تغییرات"}
          </button>
        </form>
      </div>
    </AdminLayout>
  );
}
