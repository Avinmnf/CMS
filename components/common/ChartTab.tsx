"use client";

import React, { useMemo } from "react";

export type Order = {
  id: string;
  userId: string;
  createdAt: string;
  totalPrice?: number;
};

type ChartTabProps = {
  orders: Order[];
  selected: "month" | "quarter" | "year";
  onChange: (value: "month" | "quarter" | "year") => void;
};

const ChartTab: React.FC<ChartTabProps> = ({ orders, selected, onChange }) => {
  const countOrdersInPeriod = (period: "month" | "quarter" | "year") => {
    const now = new Date();
    return orders.filter((order) => {
      const created = new Date(order.createdAt);
      if (period === "month") {
        return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
      }
      if (period === "quarter") {
        const currentQuarter = Math.floor(now.getMonth() / 3);
        const orderQuarter = Math.floor(created.getMonth() / 3);
        return orderQuarter === currentQuarter && created.getFullYear() === now.getFullYear();
      }
      if (period === "year") {
        return created.getFullYear() === now.getFullYear();
      }
      return false;
    }).length;
  };
const counts = useMemo(() => ({
  month: countOrdersInPeriod("month"),
  quarter: countOrdersInPeriod("quarter"),
  year: countOrdersInPeriod("year"),
}), [orders]);

// use counts.month, counts.quarter, counts.year in buttons


  const getButtonClass = (option: "month" | "quarter" | "year") =>
    selected === option
      ? "shadow-theme-xs text-gray-900 dark:text-white bg-white dark:bg-gray-800"
      : "text-gray-500 dark:text-gray-400";

  return (
    <div className="flex items-center gap-0.5 rounded-lg bg-gray-100 p-0.5 dark:bg-gray-900">
      <button onClick={() => onChange("month")} className={`px-3 py-2 font-medium w-full rounded-md text-theme-sm hover:text-gray-900 dark:hover:text-white ${getButtonClass("month")}`}>
        ماهانه ({counts.month})
      </button>
      <button onClick={() => onChange("quarter")} className={`px-3 py-2 font-medium w-full rounded-md text-theme-sm hover:text-gray-900 dark:hover:text-white ${getButtonClass("quarter")}`}>
        سه ماهه ({counts.quarter})
      </button>
      <button onClick={() => onChange("year")} className={`px-3 py-2 font-medium w-full rounded-md text-theme-sm hover:text-gray-900 dark:hover:text-white ${getButtonClass("year")}`}>
        سالانه ({counts.year})
      </button>
    </div>
  );
};

export default ChartTab;
