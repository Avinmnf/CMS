'use client';

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import AdminLayout from "../layout/AdminLayout";
import LineChartOne from "@/components/charts/line/LineChartOne";
import ChartTab from "@/components/common/ChartTab";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import RecentOrders from "@/components/ecommerce/RecentOrders";
import PageViewsTable from "./PageViewsTable";
import { EcommerceMetrics } from "@/components/ecommerce/EcommerceMetrics";
import Chat from "@/components/chat/chat";
import { useEffect } from "react";

export default function DashboardPage() {
const { user, isLoggedIn, isLoading } = useAuth();
const router = useRouter();

useEffect(() => {
  if (!isLoading && !isLoggedIn) {
    router.push("/login");
  }
}, [isLoading, isLoggedIn, router]);

if (isLoading) {
  return (
    <div className="flex justify-center items-center min-h-screen text-xl">
      در حال بارگذاری...
    </div>
  );
}

if (!isLoggedIn || !user) {
  return null;
}


  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-100 p-8">
        <PageBreadcrumb pageTitle="داشبورد" />

        <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-md p-6">
          <h1 className="text-3xl font-bold mb-2 text-gray-800">
            سلام، {user.name} 👋
          </h1>
          <p className="text-gray-600">به پنل مدیریت خوش اومدی!</p>
        </div>
        <Chat />
        <div className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-700">گزارش فروش</h2>
            <ChartTab />
          </div>
          <LineChartOne />
          <div className="mt-10">
            <EcommerceMetrics />
          </div>
        </div>
        <div className="mt-10">
          <RecentOrders />
        </div>
        <div className="mt-10">
          <PageViewsTable />
        </div>
      </div>
    </AdminLayout>
  );
}
