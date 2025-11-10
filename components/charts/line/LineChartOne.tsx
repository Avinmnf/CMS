"use client";

import React, { useEffect, useState, useMemo } from "react";
import { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";
import { toPersianDate } from "@/lib/persianDate";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

export type Order = {
  id: string;
  customerPhone?: string;
  totalPrice: number;
  createdAt: string;
};

type LineChartOneProps = {
  filter: "month" | "quarter" | "year";
};

export default function LineChartOne({ filter }: LineChartOneProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchOrders() {
      try {
        const res = await fetch("/api/orders/useorders");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "خطا در دریافت سفارشات");

        const allOrders: Order[] = data.map((o: any) => ({
          id: o.id,
          customerPhone: o.customerPhone || "",
          createdAt: o.createdAt,
          totalPrice: o.totalPrice || 0,
        }));

        setOrders(allOrders);
      } catch (err) {
        console.error(err);
        setOrders([]);
      } finally {
        setLoading(false);
      }
    }

    fetchOrders();
  }, []);

  // Use Persian date conversion
  const chartData = useMemo(() => {
    const months = Array(12).fill(0);
    const revenue = Array(12).fill(0);

    const now = toPersianDate(new Date());

    orders.forEach((order) => {
      const pDate = toPersianDate(new Date(order.createdAt));

      if (filter === "year" && pDate.year === now.year) {
        months[pDate.month - 1] += 1;
        revenue[pDate.month - 1] += order.totalPrice || 0;
      } else if (filter === "month" && pDate.year === now.year && pDate.month === now.month) {
        months[pDate.month - 1] += 1;
        revenue[pDate.month - 1] += order.totalPrice || 0;
      } else if (filter === "quarter" && pDate.year === now.year) {
        const currentQuarter = Math.floor((now.month - 1) / 3);
        const orderQuarter = Math.floor((pDate.month - 1) / 3);
        if (currentQuarter === orderQuarter) {
          months[pDate.month - 1] += 1;
          revenue[pDate.month - 1] += order.totalPrice || 0;
        }
      }
    });

    return { months, revenue };
  }, [orders, filter]);

  const options: ApexOptions = {
    legend: { show: false },
    colors: ["#465FFF", "#9CB9FF"],
    chart: {
      fontFamily: "Outfit, sans-serif",
      height: 310,
      type: "line",
      toolbar: { show: false },
    },
    stroke: { curve: "straight", width: 2 },
    fill: { type: "gradient", gradient: { opacityFrom: 0.55, opacityTo: 0 } },
    markers: {
      size: 0,
      strokeColors: "#fff",
      strokeWidth: 2,
      hover: { size: 6 },
    },
    grid: {
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
    },
    dataLabels: { enabled: false },
    tooltip: { enabled: true },
    xaxis: {
      type: "category",
      categories: [
        "فروردین",
        "اردیبهشت",
        "خرداد",
        "تیر",
        "مرداد",
        "شهریور",
        "مهر",
        "آبان",
        "آذر",
        "دی",
        "بهمن",
        "اسفند",
      ],
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: { labels: { style: { fontSize: "12px", colors: ["#6B7280"] } } },
  };

  const series = [
    { name: "تعداد سفارش", data: chartData.months },
    { name: "درآمد", data: chartData.revenue },
  ];

  if (loading) return <p>در حال بارگذاری داده‌های نمودار...</p>;

  return (
    <div className="max-w-full overflow-x-hidden custom-scrollbar">
      <div id="chartEight" className="w-full overflow-x-auto">
        <ReactApexChart options={options} series={series} type="area" height={310} />
      </div>
    </div>
  );
}
