"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import AdminLayout from "../layout/AdminLayout";
import LineChartOne from "@/components/charts/line/LineChartOne";
import ChartTab from "@/components/common/ChartTab";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import RecentOrders from "@/components/ecommerce/RecentOrders";
import PageViewsTable from "./PageViewsTable";
import { EcommerceMetrics } from "@/components/ecommerce/EcommerceMetrics";
import { useEffect, useState } from "react";

export type Order = {
  id: string;
  userId: string;
  totalPrice: number;
  createdAt: string;
};

export default function DashboardPage() {
  const { user, isLoggedIn, isLoading } = useAuth();
  const router = useRouter();
  const [allOrders, setAllOrders] = useState<Order[]>([]); // For chart
  const [userOrders, setUserOrders] = useState<Order[]>([]); // For metrics
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [chartFilter, setChartFilter] = useState<"month" | "quarter" | "year">("month");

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

        // All orders for chart
        const all: Order[] = data.map((o: any) => ({
          id: o.id,
          userId: o.user?.id || "",
          createdAt: o.createdAt,
          totalPrice: o.totalPrice || 0,
        }));
        setAllOrders(all);

        // Orders for metrics (user-specific filtering if needed)
        if (user) {
          const filtered: Order[] = all.filter(o => o.userId === user.id);
          setUserOrders(filtered);
        }
      } catch (err) {
        console.error(err);
        setAllOrders([]);
        setUserOrders([]);
      } finally {
        setOrdersLoading(false);
      }
    }

    fetchOrders();
  }, [user]);

  if (isLoading || ordersLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen text-xl">
        در حال بارگذاری...
      </div>
    );
  }

  if (!isLoggedIn || !user) return null;

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-100 p-8 relative">
        <PageBreadcrumb pageTitle="داشبورد" />

        {/* Welcome card */}
        <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-md p-6">
          <h1 className="text-3xl font-bold mb-2 text-gray-800">
            سلام، {user.name} 👋
          </h1>
          <p className="text-gray-600">به پنل مدیریت خوش اومدی!</p>
        </div>

        {/* Sales chart section */}
        <div className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-700">گزارش فروش</h2>
            <ChartTab 
              orders={allOrders} 
              selected={chartFilter} 
              onChange={setChartFilter} 
            />
          </div>
          <LineChartOne orders={allOrders} filter={chartFilter} />

          {/* Metrics */}
          <div className="mt-10">
            <EcommerceMetrics orders={userOrders} userId={user.id} />
          </div>
        </div>

        {/* Recent orders */}
        <div className="mt-10">
          <RecentOrders />
        </div>

        {/* Page views table */}
        <div className="mt-10">
          <PageViewsTable />
        </div>
      </div>
    </AdminLayout>
  );
}
