"use client";

import { useState, useEffect } from "react";
import AdminLayout from "@/layout/AdminLayout";
import { FaPlus, FaTrash } from "react-icons/fa6";
import Link from "next/link";

type Coupon = {
  id: string;
  title: string;
  code: string;
  description?: string;
  discountPercentage: number;
  startDate: string;
  endDate: string;
  maxUses?: number;
  active: boolean;
  message?: string;
  productId?: string;
  categoryId?: string;
};

export default function CouponListPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function fetchCoupons() {
    try {
      const res = await fetch("/api/coupons/list");
      const json = await res.json();
      if (res.ok) setCoupons(json.coupons || []);
      else console.error(json.error);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCoupons();
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("آیا مطمئن هستید که می‌خواهید این کوپن را حذف کنید؟")) return;

    setDeletingId(id);
    try {
      const res = await fetch(`/api/coupons/list?id=${id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        alert("❌ " + (json.error || "Failed to delete coupon"));
      } else {
        setCoupons((prev) => prev.filter((c) => c.id !== id));
      }
    } catch (err) {
      console.error(err);
      alert("❌ Server error");
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) return <AdminLayout>Loading...</AdminLayout>;

  return (
    <AdminLayout>
      <div className=" mx-auto p-4">
        <div className="flex justify-between">
          <h1 className="text-2xl font-semibold mb-4">کوپن ها</h1>
          <Link
            href="/coupons/add"
            className="bg-blue-600 text-white w-32 h-10 rounded shadow flex gap-2 items-center justify-center hover:bg-blue-700 hover:text-white"
          >
            <FaPlus className="inherit text-white" />
            <span className="text-white"> افزودن کوپن</span>
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-center border border-gray-200 divide-y divide-gray-200">
            <thead className="bg-gray-50 text-center">
              <tr>
                <th className="px-4 py-2 text-sm font-medium text-gray-700">
                  عنوان
                </th>
                <th className="px-4 py-2 text-sm font-medium text-gray-700">
                  کد
                </th>
                <th className="px-4 py-2 text-sm font-medium text-gray-700">
                  درصد تخفیف
                </th>
                <th className="px-4 py-2 text-sm font-medium text-gray-700">
                  شروع
                </th>
                <th className="px-4 py-2 text-sm font-medium text-gray-700">
                  پایان
                </th>
                <th className="px-4 py-2 text-sm font-medium text-gray-700">
                  Max Uses
                </th>
                <th className="px-4 py-2 text-sm font-medium text-gray-700">
                  وضعیت
                </th>
                <th className="px-4 py-2 text-sm font-medium text-gray-700">
                  پیام
                </th>
                <th className="px-4 py-2 text-sm font-medium text-gray-700">
                  عملیات
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {coupons.map((coupon) => (
                <tr key={coupon.id}>
                  <td className="px-4 py-2 border-l">{coupon.title}</td>
                  <td className="px-4 py-2 border-l">{coupon.code}</td>
                  <td className="px-4 py-2 border-l">
                    {coupon.discountPercentage}
                  </td>
                  <td className="px-4 py-2 border-l">
                    {new Date(coupon.startDate).toLocaleString("fa-IR", {
                      hour: "2-digit",
                      minute: "2-digit",
                      year: "numeric",
                      month: "2-digit",
                      day: "2-digit",
                    })}
                  </td>
                  <td className="px-4 py-2 border-l">
                    {new Date(coupon.endDate).toLocaleString("fa-IR", {
                      hour: "2-digit",
                      minute: "2-digit",
                      year: "numeric",
                      month: "2-digit",
                      day: "2-digit",
                    })}
                  </td>
                  <td className="px-4 py-2 border-l">
                    {coupon.maxUses ?? "∞"}
                  </td>
                  <td className="px-4 py-2 border-l">
                    {coupon.active ? "✅" : "❌"}
                  </td>
                  <td className="px-4 py-2 border-l text-sm">
                    {coupon.message
                      ? coupon.message.split(" ").length > 3
                        ? coupon.message.split(" ").slice(0, 3).join(" ") +
                          "..."
                        : coupon.message
                      : "-"}
                  </td>
                  <td className="px-4 py-2 border-l flex gap-2 justify-center">
                    <Link
                      href={`/coupons/edit/${coupon.id}`}
                      className="bg-yellow-500 text-white px-3 py-1 rounded hover:bg-yellow-600"
                    >
                      ویرایش
                    </Link>
                    <button
                      onClick={() => handleDelete(coupon.id)}
                      disabled={deletingId === coupon.id}
                      className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700"
                    >
                      {deletingId === coupon.id ? "در حال حذف..." : <FaTrash />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
