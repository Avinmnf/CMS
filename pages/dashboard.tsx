"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import AdminLayout from "../layout/AdminLayout";
import LineChartOne from "@/components/charts/line/LineChartOne";
import PageViewsTable from "./PageViewsTable";
import { EcommerceMetrics } from "@/components/ecommerce/EcommerceMetrics";
import RecentProducts from "@/components/ecommerce/RecentProducts";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toPersianDate } from "@/lib/persianDate"; // Import your custom calendar

export type Order = {
  id: string;
  userId: string;
  customerName?: string;
  totalPrice: number;
  createdAt: string;
};

type Activity = {
  action: string;
  user: string;
  time: string;
};

export default function DashboardPage() {
  const { user, isLoggedIn, isLoading } = useAuth();
  const router = useRouter();

  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [chartFilter, setChartFilter] = useState<"month" | "quarter" | "year">(
    "month"
  );
  const [activeView, setActiveView] = useState<
    "overview" | "analytics" | "reports"
  >("overview");
  const [recentActivities, setRecentActivities] = useState<Activity[]>([]);
  const [quickStats, setQuickStats] = useState<
    { label: string; value: string; change: string; trend: "up" | "down" }[]
  >([]);

  // Redirect if not logged in
  useEffect(() => {
    if (!isLoading && !isLoggedIn) {
      router.push("/login");
    }
  }, [isLoading, isLoggedIn, router]);

  // Fetch orders
  useEffect(() => {
    async function fetchOrders() {
      try {
        const res = await fetch("/api/orders/useorders");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "خطا در دریافت سفارشات");

        const all: Order[] = data.map((o: any) => ({
          id: o.id,
          userId: "", // you don't have a user relation here
          customerName: o.customerName || "ناشناس",
          createdAt: o.createdAt,
          totalPrice: o.totalPrice || 0,
        }));

        setAllOrders(all);

        if (user) {
          setUserOrders(all.filter((o) => o.userId === user.id));
        }

        // Prepare quick stats using custom Persian calendar
        const today = toPersianDate(new Date()).format("YYYY-MM-DD");
        const yesterday = toPersianDate(new Date(Date.now() - 24 * 60 * 60 * 1000)).format("YYYY-MM-DD");

        // Filter today's orders
        const todaysOrders = all.filter(
          (o) => toPersianDate(new Date(o.createdAt)).format("YYYY-MM-DD") === today
        );

        // Filter yesterday's orders
        const yesterdaysOrders = all.filter(
          (o) => toPersianDate(new Date(o.createdAt)).format("YYYY-MM-DD") === yesterday
        );

        // Number of orders
        const ordersToday = todaysOrders.length;
        const ordersYesterday = yesterdaysOrders.length;

        // Total revenue (assuming totalPrice is in rial, convert to toman)
        const totalRevenueToday = todaysOrders.reduce(
          (acc, o) => acc + Number(o.totalPrice) / 10,
          0
        );

        const totalRevenueYesterday = yesterdaysOrders.reduce(
          (acc, o) => acc + Number(o.totalPrice) / 10,
          0
        );

        // Calculate change percentage
        function calcChange(todayValue: number, yesterdayValue: number) {
          if (yesterdayValue === 0) return todayValue > 0 ? "+100%" : "0%";
          const diff = todayValue - yesterdayValue;
          const percent = ((diff / yesterdayValue) * 100).toFixed(0);
          return `${diff >= 0 ? "+" : ""}${percent}%`;
        }

        // Set quick stats
        setQuickStats([
          {
            label: "سفارشات امروز",
            value: `${ordersToday}`,
            change: calcChange(ordersToday, ordersYesterday),
            trend: ordersToday >= ordersYesterday ? "up" : "down",
          },
          {
            label: "درآمد امروز",
            value: `${Math.round(totalRevenueToday).toLocaleString()} تومان`,
            change: calcChange(totalRevenueToday, totalRevenueYesterday),
            trend: totalRevenueToday >= totalRevenueYesterday ? "up" : "down",
          },
        ]);

        // Prepare recent activities using custom Persian calendar
        const recent = all
          .sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
          .slice(0, 3)
          .map((o) => {
            const date = new Date(o.createdAt);
            const persianDate = toPersianDate(date);
            const time = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')} ${persianDate.format("YYYY/MM/DD")}`;
            
            return {
              action: "سفارش جدید",
              user: o.customerName || "ناشناس",
              time: time,
            };
          });

        setRecentActivities(recent);
      } catch (err) {
        console.error(err);
        setAllOrders([]);
        setUserOrders([]);
        setQuickStats([]);
        setRecentActivities([]);
      } finally {
        setOrdersLoading(false);
      }
    }

    fetchOrders();
  }, [user]);

  if (isLoading || ordersLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="flex flex-col items-center space-y-6">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-gray-200 rounded-full"></div>
            <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin absolute top-0 left-0"></div>
          </div>
          <div className="text-center">
            <p className="text-gray-600 font-medium">در حال بارگذاری دشبورد</p>
            <p className="text-gray-400 text-sm mt-1">
              لطفا چند لحظه صبر کنید...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!isLoggedIn || !user) return null;

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-100">
        <div className="p-8">
          {/* Header */}
          <div className="mb-5">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              داشبورد
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              مدیریت و تحلیل عملکرد سیستم
            </p>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
            <div className="col-span-1 lg:col-span-2 xl:col-span-4">
              <EcommerceMetrics />
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
            {/* Sales Chart */}
            <div className="xl:col-span-2">
              <div className="bg-white/80 backdrop-blur-sm rounded-3xl border border-gray-200/60 shadow-sm hover:shadow-md transition-all duration-500 p-8">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">
                      تحلیل فروش
                    </h2>
                    <p className="text-gray-500">روند فروش و عملکرد مالی</p>
                  </div>
                  <div className="flex items-center gap-3"></div>
                </div>
                <div className="relative">
                  <LineChartOne filter={chartFilter} />
                </div>
              </div>
            </div>

            {/* Quick Stats and Recent Activities */}
            <div className="space-y-8">
              <div className="bg-white/80 backdrop-blur-sm rounded-3xl border border-gray-200/60 shadow-sm p-6">
                <h3 className="font-semibold text-gray-900 mb-4">آمار سریع</h3>
                <div className="space-y-4">
                  {quickStats.map((stat, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 hover:bg-gray-50/50 rounded-2xl transition-colors duration-300"
                    >
                      <div>
                        <p className="text-sm text-gray-600">{stat.label}</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {stat.value}
                        </p>
                      </div>
                      <div
                        className={`flex items-center gap-1 text-sm ${
                          stat.trend === "up"
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        <span>{stat.change}</span>
                        <svg
                          className={`w-4 h-4 ${
                            stat.trend === "down" ? "rotate-180" : ""
                          }`}
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white/80 backdrop-blur-sm rounded-3xl border border-gray-200/60 shadow-sm p-6">
                <h3 className="font-semibold text-gray-900 mb-4">
                  فعالیت‌های اخیر
                </h3>
                <div className="space-y-3">
                  {recentActivities.map((activity, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 p-3 hover:bg-gray-50/50 rounded-2xl transition-colors duration-300"
                    >
                      <div className="w-10 h-10 bg-blue-100 rounded-2xl flex items-center justify-center">
                        <span className="text-blue-600 text-sm">👤</span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">
                          {activity.action}
                        </p>
                        <p className="text-xs text-gray-500">
                          {activity.user} • {activity.time}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Products */}
          <div className="mt-8">
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl border border-gray-200/60 shadow-sm hover:shadow-md transition-all duration-500 p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    محصولات اخیر
                  </h3>
                  <p className="text-gray-500 text-sm mt-1">
                    آخرین محصولات اضافه شده
                  </p>
                </div>
                <Link
                  href="/products"
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors duration-300 flex items-center gap-1"
                >
                  مشاهده همه
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 19l-7-7m0 0l7-7m-7 7h18"
                    />
                  </svg>
                </Link>
              </div>
              <RecentProducts />
            </div>

            {/* Page Views */}
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl mt-4 border border-gray-200/60 shadow-sm hover:shadow-md transition-all duration-500 p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    آمار بازدید صفحات
                  </h3>
                  <p className="text-gray-500 text-sm mt-1">
                    تجزیه و تحلیل بازدید صفحات
                  </p>
                </div>
              </div>
              <PageViewsTable />
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}