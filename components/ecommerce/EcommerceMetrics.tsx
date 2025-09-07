"use client";

import React, { useEffect, useState } from "react";
import { Order } from "@/pages/dashboard"; // import type from your DashboardPage

type EcommerceMetricsProps = {
  orders: Order[];
  userId: string;
};

export const EcommerceMetrics: React.FC<EcommerceMetricsProps> = ({ orders, userId }) => {
  const [orderCount, setOrderCount] = useState<number | null>(null);
  const [customerCount, setCustomerCount] = useState<number | null>(null);
  const [orderPrevCount, setOrderPrevCount] = useState<number>(3000);
  const [customerPrevCount, setCustomerPrevCount] = useState<number>(2800);

  useEffect(() => {
    // total orders
    setOrderCount(orders.length);

    // unique customers based on userId
    const uniqueCustomers = new Set(orders.map(o => o.userId)).size;
    setCustomerCount(uniqueCustomers);
  }, [orders]);

  // percentage change for orders
  const orderPercentChange =
    orderCount !== null && orderPrevCount
      ? (((orderCount - orderPrevCount) / orderPrevCount) * 100).toFixed(2)
      : null;
  const orderIsPositive =
    orderPercentChange !== null && parseFloat(orderPercentChange) >= 0;

  // percentage change for customers
  const customerPercentChange =
    customerCount !== null && customerPrevCount
      ? (((customerCount - customerPrevCount) / customerPrevCount) * 100).toFixed(2)
      : null;
  const customerIsPositive =
    customerPercentChange !== null && parseFloat(customerPercentChange) >= 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6">
      {/* Customers Metric */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 md:p-6">
        <div className="flex items-center justify-center w-12 h-12 bg-gray-100 rounded-xl">
          {/* SVG icon */}
        </div>
        <div className="flex items-end justify-between mt-5">
          <div>
            <span className="text-sm text-gray-500">Customers</span>
            <h4 className="mt-2 font-bold text-gray-800 text-title-sm">
              {customerCount !== null ? customerCount.toLocaleString() : "..."}
            </h4>
          </div>
          <div className="flex items-center gap-1">
            {customerPercentChange !== null ? `${customerPercentChange}%` : "..."}
            {/* arrow icon */}
          </div>
        </div>
      </div>

      {/* Orders Metric */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 md:p-6">
        <div className="flex items-center justify-center w-12 h-12 bg-gray-100 rounded-xl">
          {/* SVG icon */}
        </div>
        <div className="flex items-end justify-between mt-5">
          <div>
            <span className="text-sm text-gray-500">Orders</span>
            <h4 className="mt-2 font-bold text-gray-800 text-title-sm">
              {orderCount !== null ? orderCount.toLocaleString() : "..."}
            </h4>
          </div>
          <div className="flex items-center gap-1">
            {orderPercentChange !== null ? `${orderPercentChange}%` : "..."}
            {/* arrow icon */}
          </div>
        </div>
      </div>
    </div>
  );
};
