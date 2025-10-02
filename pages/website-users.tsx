"use client";

import { useEffect, useState } from "react";
import AdminLayout from "@/layout/AdminLayout";

interface Role {
  id: string;
  name: string;
}

interface User {
  id: string;
  phone: number;
  name: string;
  email: string;
  gender?: string;
  address?: string;
  birthDate?: string;
  imageUrl?: string;
  createdAt: string;
  role: Role;
}

export default function ClientsPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function fetchClients() {
      try {
        setLoading(true);
        const res = await fetch("/api/users/website-users");
        if (!res.ok) {
          throw new Error(`Failed: ${res.status} ${res.statusText}`);
        }
        const data = await res.json();
        setUsers(data.users || []);
        setError(null);
      } catch (err: any) {
        console.error("Error fetching clients:", err);
        setError(err.message || "خطا در دریافت کاربران");
      } finally {
        setLoading(false);
      }
    }

    fetchClients();
  }, []);

  const filteredUsers = users.filter(
    (u) =>
      u.name?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <p className="text-gray-500 p-6">در حال بارگذاری...</p>;
  }

  if (error) {
    return <p className="text-red-500 p-6">خطا: {error}</p>;
  }

  if (!users.length) {
    return (
      <p className="text-gray-500 p-6">
        هیچ کاربر client یا vipclient یافت نشد.
      </p>
    );
  }

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold text-gray-700">
            کاربران وبسایت و VIP
          </h1>
          <input
            type="text"
            placeholder="جستجو بر اساس نام یا ایمیل..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring focus:ring-blue-200 w-72"
          />
        </div>
        <div className="w-full h-1 bg-gray-200 mb-6"></div>
        <div className="overflow-x-auto rounded-xl shadow-md">
          <table className="w-full border border-gray-300 border-collapse text-sm text-right">
            <thead>
              <tr className="bg-gray-100">
                <th className="border p-3">شناسه</th>
                <th className="border p-3">نام</th>
                <th className="border p-3">ایمیل</th>
                <th className="border p-3">جنسیت</th>
                <th className="border p-3">آدرس</th>
                <th className="border p-3">شماره</th>
                <th className="border p-3">تاریخ تولد</th>
                <th className="border p-3">نقش</th>
                <th className="border p-3">تاریخ عضویت</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="border p-3">{user.id}</td>
                    <td className="border p-3">{user.name}</td>
                    <td className="border p-3">{user.email}</td>
                    <td className="border p-3">{user.gender || "-"}</td>
                    <td className="border p-3">{user.address || "-"}</td>
                    <td className="border p-3">{user.phone || "-"}</td>
                    <td className="border p-3">
                      {user.birthDate
                        ? new Date(user.birthDate).toLocaleDateString("fa-IR")
                        : "-"}
                    </td>
                    <td className="border p-3">{user.role?.name}</td>
                    <td className="border p-3">
                      {new Date(user.createdAt).toLocaleDateString("fa-IR")}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="text-center p-4 text-gray-500">
                    نتیجه‌ای یافت نشد
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
