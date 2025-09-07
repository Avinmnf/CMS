"use client";

import React, { useEffect, useState } from "react";

export const EcommerceMetrics = () => {
  const [orderCount, setOrderCount] = useState<number | null>(null);
  const [customerCount, setCustomerCount] = useState<number | null>(null);
  const [orderPrevCount, setOrderPrevCount] = useState<number>(3000); // previous orders count for percentage
  const [customerPrevCount, setCustomerPrevCount] = useState<number>(2800); // previous customers count for percentage

  useEffect(() => {
    async function fetchOrders() {
      try {
        const res = await fetch("/api/orders/useorders");
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || "خطا در دریافت سفارشات");

        // total orders
        setOrderCount(Array.isArray(data) ? data.length : 0);

        // unique customers based on userId
        const uniqueCustomers = Array.isArray(data)
          ? new Set(data.map((o) => o.userId)).size
          : 0;
        setCustomerCount(uniqueCustomers);
      } catch (err) {
        console.error(err);
        setOrderCount(0);
        setCustomerCount(0);
      }
    }

    fetchOrders();
  }, []);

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
      ? (((customerCount - customerPrevCount) / customerPrevCount) * 100).toFixed(
          2
        )
      : null;
  const customerIsPositive =
    customerPercentChange !== null && parseFloat(customerPercentChange) >= 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6">
      {/* Customers Metric */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 md:p-6">
        <div className="flex items-center justify-center w-12 h-12 bg-gray-100 rounded-xl">
          <svg
            className="w-6 h-6"
            fill="#000000"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fillRule="evenodd"
              d="M3.5 8a5.5 5.5 0 118.596 4.547 9.005 9.005 0 015.9 8.18.75.75 0 01-1.5.045 7.5 7.5 0 00-14.993 0 .75.75 0 01-1.499-.044 9.005 9.005 0 015.9-8.181A5.494 5.494 0 013.5 8zM9 4a4 4 0 100 8 4 4 0 000-8z"
            />
            <path d="M17.29 8c-.148 0-.292.01-.434.03a.75.75 0 11-.212-1.484 4.53 4.53 0 013.38 8.097 6.69 6.69 0 013.956 6.107.75.75 0 01-1.5 0 5.193 5.193 0 00-3.696-4.972l-.534-.16v-1.676l.41-.209A3.03 3.03 0 0017.29 8z" />
          </svg>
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
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {customerIsPositive ? (
                <path
                  d="M12 4L12 20M12 4L18 10M12 4L6 10"
                  stroke="#16a34a"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : (
                <path
                  d="M12 20L12 4M12 20L18 14M12 20L6 14"
                  stroke="#dc2626"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </svg>
          </div>
        </div>
      </div>

      {/* Orders Metric */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 md:p-6">
        <div className="flex items-center justify-center w-12 h-12 bg-gray-100 rounded-xl">
          <svg
            className="w-6 h-6"
            fill="#000000"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fillRule="evenodd"
              d="M12 1.25C11.3953 1.25 10.8384 1.40029 10.2288 1.65242C9.64008 1.89588 8.95633 2.25471 8.1049 2.70153L6.03739 3.78651C4.99242 4.33487 4.15616 4.77371 3.51047 5.20491C2.84154 5.65164 2.32632 6.12201 1.95112 6.75918C1.57718 7.39421 1.40896 8.08184 1.32829 8.90072C1.24999 9.69558 1.24999 10.6731 1.25 11.9026V12.0974C1.24999 13.3268 1.24999 14.3044 1.32829 15.0993C1.40896 15.9182 1.57718 16.6058 1.95112 17.2408C2.32632 17.878 2.84154 18.3484 3.51047 18.7951C4.15616 19.2263 4.99241 19.6651 6.03737 20.2135L8.10481 21.2984C8.95628 21.7453 9.64006 22.1041 10.2288 22.3476C10.8384 22.5997 11.3953 22.75 12 22.75C12.6047 22.75 13.1616 22.5997 13.7712 22.3476C14.3599 22.1041 15.0437 21.7453 15.8951 21.2985L17.9626 20.2135C19.0076 19.6651 19.8438 19.2263 20.4895 18.7951C21.1585 18.3484 21.6737 17.878 22.0489 17.2408C22.4228 16.6058 22.591 15.9182 22.6717 15.0993C22.75 14.3044 22.75 13.3269 22.75 12.0975V11.9025C22.75 10.6731 22.75 9.69557 22.6717 8.90072C22.591 8.08184 22.4228 7.39421 22.0489 6.75918C21.6737 6.12201 21.1585 5.65164 20.4895 5.20491C19.8438 4.77371 19.0076 4.33487 17.9626 3.7865L15.8951 2.70154C15.0437 2.25472 14.3599 1.89589 13.7712 1.65242C13.1616 1.40029 12.6047 1.25 12 1.25Z"
            />
          </svg>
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
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {orderIsPositive ? (
                <path
                  d="M12 4L12 20M12 4L18 10M12 4L6 10"
                  stroke="#16a34a"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : (
                <path
                  d="M12 20L12 4M12 20L18 14M12 20L6 14"
                  stroke="#dc2626"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};
