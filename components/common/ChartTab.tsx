"use client";

import React, { useEffect, useState, useMemo } from "react";
import persianDate from "persian-date";

export type Order = {
  id: string;
  customerPhone: string;
  createdAt: string;
  totalPrice?: number;
};

type ChartTabProps = {
  selected: "month" | "quarter" | "year";
  onChange: (value: "month" | "quarter" | "year") => void;
};

const ChartTab: React.FC<ChartTabProps> = ({ selected, onChange }) => {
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

  const countOrdersInPeriod = (period: "month" | "quarter" | "year") => {
    const now = new persianDate(); // current Persian date
    return orders.filter((order) => {
      const orderDate = new persianDate(new Date(order.createdAt));

      if (period === "month") {
        return orderDate.month() === now.month() && orderDate.year() === now.year();
      }
      if (period === "quarter") {
        const currentQuarter = Math.floor((now.month() - 1) / 3);
        const orderQuarter = Math.floor((orderDate.month() - 1) / 3);
        return orderQuarter === currentQuarter && orderDate.year() === now.year();
      }
      if (period === "year") {
        return orderDate.year() === now.year();
      }
      return false;
    }).length;
  };

  const counts = useMemo(
    () => ({
      month: countOrdersInPeriod("month"),
      quarter: countOrdersInPeriod("quarter"),
      year: countOrdersInPeriod("year"),
    }),
    [orders]
  );

  const getButtonClass = (option: "month" | "quarter" | "year") =>
    selected === option
      ? "shadow-theme-xs text-gray-900 dark:text-white bg-white dark:bg-gray-800"
      : "text-gray-500 dark:text-gray-400";

  if (loading) return <p>در حال بارگذاری سفارشات...</p>;

  return (
    <div className="flex items-center gap-0.5 rounded-lg bg-gray-100 p-0.5 dark:bg-gray-900">
      <button
        onClick={() => onChange("month")}
        className={`px-3 py-2 font-medium w-full rounded-md text-theme-sm hover:text-gray-900 dark:hover:text-white ${getButtonClass(
          "month"
        )}`}
      >
        ماهانه ({counts.month})
      </button>
      <button
        onClick={() => onChange("quarter")}
        className={`px-3 py-2 font-medium w-full rounded-md text-theme-sm hover:text-gray-900 dark:hover:text-white ${getButtonClass(
          "quarter"
        )}`}
      >
        سه ماهه ({counts.quarter})
      </button>
      <button
        onClick={() => onChange("year")}
        className={`px-3 py-2 font-medium w-full rounded-md text-theme-sm hover:text-gray-900 dark:hover:text-white ${getButtonClass(
          "year"
        )}`}
      >
        سالانه ({counts.year})
      </button>
    </div>
  );
};

export default ChartTab;
