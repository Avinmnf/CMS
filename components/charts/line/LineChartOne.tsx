"use client";

import React, { useMemo } from "react";
import { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";

const ReactApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
});

export type Order = {
  id: string;
  userId: string;
  totalPrice: number;
  createdAt: string;
};

type LineChartOneProps = {
  orders: Order[];
  filter: "month" | "quarter" | "year";
};

export default function LineChartOne({ orders, filter }: LineChartOneProps) {
  const chartData = useMemo(() => {
    const now = new Date();
    const months = Array(12).fill(0);
    const revenue = Array(12).fill(0);

    orders.forEach((order) => {
      const date = new Date(order.createdAt);
      const monthIndex = date.getMonth();
      const year = date.getFullYear();
      const currentYear = now.getFullYear();

if (filter === "month" && year === currentYear) {
  months[monthIndex] += 1;
  revenue[monthIndex] += order.totalPrice || 0;
}
 else if (filter === "quarter" && year === currentYear) {
        const currentQuarter = Math.floor(now.getMonth() / 3);
        if (Math.floor(monthIndex / 3) === currentQuarter) {
          months[monthIndex] += 1;
          revenue[monthIndex] += order.totalPrice || 0;
        }
      } else if (filter === "year" && year === currentYear) {
        months[monthIndex] += 1;
        revenue[monthIndex] += order.totalPrice || 0;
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

  return (
    <div className="max-w-full overflow-x-hideen custom-scrollbar">
      <div id="chartEight" className="min-w-[1000px]">
        <ReactApexChart
          options={options}
          series={series}
          type="area"
          height={310}
        />
      </div>
    </div>
  );
}
