"use client";

import { useState, useEffect } from "react";
import AdminLayout from "@/layout/AdminLayout";
import { FaPlus, FaTrash, FaEdit, FaSearch, FaFilter, FaCalendarAlt, FaPercentage, FaTags } from "react-icons/fa";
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
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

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

  const filteredCoupons = coupons.filter(coupon => {
    const matchesSearch = coupon.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         coupon.code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || 
                         (statusFilter === "active" && coupon.active) ||
                         (statusFilter === "inactive" && !coupon.active);
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (active: boolean) => {
    return active ? (
      <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium flex items-center gap-1 w-fit mx-auto">
        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
        فعال
      </span>
    ) : (
      <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium flex items-center gap-1 w-fit mx-auto">
        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
        غیرفعال
      </span>
    );
  };

  const getDateStatus = (startDate: string, endDate: string) => {
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (now < start) return "upcoming";
    if (now > end) return "expired";
    return "active";
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto p-6">
        {/* Header Section */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">مدیریت کوپن ها</h1>
            <p className="text-gray-600 mt-2">مدیریت و پیگیری کوپن های تخفیف</p>
          </div>
          <Link
            href="/coupons/add"
            className="bg-blue-700 text-white px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 flex items-center gap-2 group hover:scale-105"
          >
            <FaPlus className="text-white text-lg group-hover:rotate-90 transition-transform duration-300" />
            <span className="text-white">ایجاد کوپن جدید</span>
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">کل کوپن ها</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{coupons.length}</p>
              </div>
              <div className="p-3 bg-blue-50 rounded-xl">
                <FaTags className="text-blue-600 text-xl" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">کوپن های فعال</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {coupons.filter(c => c.active).length}
                </p>
              </div>
              <div className="p-3 bg-green-50 rounded-xl">
                <FaPercentage className="text-green-600 text-xl" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">در حال اجرا</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {coupons.filter(c => {
                    const now = new Date();
                    return new Date(c.startDate) <= now && new Date(c.endDate) >= now;
                  }).length}
                </p>
              </div>
              <div className="p-3 bg-purple-50 rounded-xl">
                <FaCalendarAlt className="text-purple-600 text-xl" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">منقضی شده</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {coupons.filter(c => new Date(c.endDate) < new Date()).length}
                </p>
              </div>
              <div className="p-3 bg-red-50 rounded-xl">
                <FaCalendarAlt className="text-red-600 text-xl" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <FaSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="جستجو در عنوان یا کد کوپن..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-4 pr-10 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
              >
                <option value="all">همه وضعیت ها</option>
                <option value="active">فعال</option>
                <option value="inactive">غیرفعال</option>
              </select>
              <button className="px-4 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all duration-300 flex items-center gap-2">
                <FaFilter className="text-gray-600" />
                فیلتر پیشرفته
              </button>
            </div>
          </div>
        </div>

        {/* Coupons Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredCoupons.map((coupon) => {
            const dateStatus = getDateStatus(coupon.startDate, coupon.endDate);
            const isExpired = dateStatus === "expired";
            const isUpcoming = dateStatus === "upcoming";
            
            return (
              <div 
                key={coupon.id}
                className={`bg-white rounded-2xl p-6 shadow-sm border-2 transition-all duration-300 hover:shadow-md ${
                  isExpired ? 'border-red-100 opacity-75' : 
                  isUpcoming ? 'border-orange-100' : 'border-green-100'
                }`}
              >
                {/* Header */}
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-lg text-gray-900">{coupon.title}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <code className="bg-gray-100 px-3 py-1 rounded-lg text-sm font-mono text-gray-800">
                        {coupon.code}
                      </code>
                      {getStatusBadge(coupon.active)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-blue-600">
                      {coupon.discountPercentage}%
                    </div>
                    <div className="text-sm text-gray-500">تخفیف</div>
                  </div>
                </div>

                {/* Description */}
                {coupon.message && (
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                    {coupon.message}
                  </p>
                )}

                {/* Dates */}
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">شروع:</span>
                    <span className="text-gray-700 font-medium">
                      {new Date(coupon.startDate).toLocaleString("fa-IR")}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">پایان:</span>
                    <span className={`font-medium ${
                      isExpired ? 'text-red-600' : 'text-gray-700'
                    }`}>
                      {new Date(coupon.endDate).toLocaleString("fa-IR")}
                    </span>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <span>حداکثر استفاده:</span>
                    <span className="font-medium">{coupon.maxUses ?? "∞"}</span>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      href={`/coupons/edit/${coupon.id}`}
                      className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-300"
                      title="ویرایش"
                    >
                      <FaEdit />
                    </Link>
                    <button
                      onClick={() => handleDelete(coupon.id)}
                      disabled={deletingId === coupon.id}
                      className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all duration-300 disabled:opacity-50"
                      title="حذف"
                    >
                      {deletingId === coupon.id ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                      ) : (
                        <FaTrash />
                      )}
                    </button>
                  </div>
                </div>

                {/* Status Indicator */}
                {isExpired && (
                  <div className="absolute top-4 left-4">
                    <span className="bg-red-500 text-white px-2 py-1 rounded-full text-xs">
                      منقضی شده
                    </span>
                  </div>
                )}
                {isUpcoming && (
                  <div className="absolute top-4 left-4">
                    <span className="bg-orange-500 text-white px-2 py-1 rounded-full text-xs">
                      به زودی
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Empty State */}
        {filteredCoupons.length === 0 && (
          <div className="text-center py-12">
            <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <FaTags className="text-3xl text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">کوپنی یافت نشد</h3>
            <p className="text-gray-600 mb-6">
              {searchTerm || statusFilter !== "all" 
                ? "هیچ کوپنی با فیلترهای اعمال شده مطابقت ندارد."
                : "هنوز کوپنی ایجاد نکرده اید."}
            </p>
            {!searchTerm && statusFilter === "all" && (
              <Link
                href="/coupons/add"
                className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors duration-300 inline-flex items-center gap-2"
              >
                <FaPlus />
                ایجاد اولین کوپن
              </Link>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}