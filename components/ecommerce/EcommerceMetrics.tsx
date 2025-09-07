"use client";

import React, { useEffect, useState } from "react";
import { Order } from "@/pages/dashboard"; // import type from your DashboardPage

type EcommerceMetricsProps = {
  orders: Order[];
  userId: string;
};

export const EcommerceMetrics: React.FC<EcommerceMetricsProps> = ({
  orders,
  userId,
}) => {
  const [orderCount, setOrderCount] = useState<number | null>(null);
  const [customerCount, setCustomerCount] = useState<number | null>(null);
  const [orderPrevCount, setOrderPrevCount] = useState<number>(3000);
  const [customerPrevCount, setCustomerPrevCount] = useState<number>(2800);

  useEffect(() => {
    // total orders
    setOrderCount(orders.length);

    // unique customers based on userId
    const uniqueCustomers = new Set(orders.map((o) => o.userId)).size;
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
      ? (
          ((customerCount - customerPrevCount) / customerPrevCount) *
          100
        ).toFixed(2)
      : null;
  const customerIsPositive =
    customerPercentChange !== null && parseFloat(customerPercentChange) >= 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6">
      {/* Customers Metric */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 md:p-6">
        <div className="flex items-center justify-center w-12 h-12 bg-gray-100 rounded-xl">
          <svg
            className="w-9 h-9"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <g id="SVGRepo_bgCarrier" strokeWidth={0}></g>
            <g
              id="SVGRepo_tracerCarrier"
              strokeLinecap="round"
              strokeLinejoin="round"
            ></g>
            <g id="SVGRepo_iconCarrier">
              <circle
                cx={10}
                cy={6}
                r={4}
                stroke="#1C274C"
                strokeWidth={1.5}
              ></circle>
              <path
                opacity={0.5}
                d="M18 17.5C18 19.9853 18 22 10 22C2 22 2 19.9853 2 17.5C2 15.0147 5.58172 13 10 13C14.4183 13 18 15.0147 18 17.5Z"
                stroke="#1C274C"
                strokeWidth={1.5}
              ></path>
              <path
                d="M18.0885 12.5385L18.5435 11.9423L18.0885 12.5385ZM19 8.64354L18.4681 9.17232C18.6089 9.31392 18.8003 9.39354 19 9.39354C19.1997 9.39354 19.3911 9.31392 19.5319 9.17232L19 8.64354ZM19.9115 12.5385L19.4565 11.9423L19.9115 12.5385ZM18.5435 11.9423C18.0571 11.571 17.619 11.274 17.2659 10.8891C16.9387 10.5324 16.75 10.1638 16.75 9.69973H15.25C15.25 10.6481 15.6642 11.362 16.1606 11.9031C16.6311 12.4161 17.2372 12.8322 17.6335 13.1347L18.5435 11.9423ZM16.75 9.69973C16.75 9.28775 16.9898 8.95469 17.2973 8.81862C17.5635 8.7008 17.9874 8.68874 18.4681 9.17232L19.5319 8.11476C18.6627 7.24047 17.5865 7.0503 16.6903 7.44694C15.8352 7.82533 15.25 8.69929 15.25 9.69973H16.75ZM17.6335 13.1347C17.7825 13.2483 17.9756 13.3959 18.1793 13.5111C18.3832 13.6265 18.6656 13.75 19 13.75V12.25C19.0344 12.25 19.0168 12.2615 18.9179 12.2056C18.8187 12.1495 18.7061 12.0663 18.5435 11.9423L17.6335 13.1347ZM20.3665 13.1347C20.7628 12.8322 21.3689 12.4161 21.8394 11.9031C22.3358 11.362 22.75 10.6481 22.75 9.69973H21.25C21.25 10.1638 21.0613 10.5324 20.7341 10.8891C20.381 11.274 19.9429 11.571 19.4565 11.9423L20.3665 13.1347ZM22.75 9.69973C22.75 8.69929 22.1648 7.82533 21.3097 7.44694C20.4135 7.0503 19.3373 7.24047 18.4681 8.11476L19.5319 9.17232C20.0126 8.68874 20.4365 8.7008 20.7027 8.81862C21.0102 8.95469 21.25 9.28775 21.25 9.69973H22.75ZM19.4565 11.9423C19.2939 12.0663 19.1813 12.1495 19.0821 12.2056C18.9832 12.2615 18.9656 12.25 19 12.25V13.75C19.3344 13.75 19.6168 13.6265 19.8207 13.5111C20.0244 13.3959 20.2175 13.2483 20.3665 13.1347L19.4565 11.9423Z"
                fill="#1C274C"
              ></path>
            </g>
          </svg>{" "}
        </div>
        <div className="flex items-end justify-between mt-5">
          <div>
            <span className="text-sm text-gray-500">Customers</span>
            <h4 className="mt-2 font-bold text-gray-800 text-title-sm">
              {customerCount !== null ? customerCount.toLocaleString() : "..."}
            </h4>
          </div>
        </div>
      </div>

      {/* Orders Metric */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 md:p-6">
        <div className="flex items-center justify-center w-12 h-12 bg-gray-100 rounded-xl">
          <svg
            className="w-10 h-10"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <g id="SVGRepo_bgCarrier" strokeWidth={0}></g>
            <g
              id="SVGRepo_tracerCarrier"
              strokeLinecap="round"
              strokeLinejoin="round"
            ></g>
            <g id="SVGRepo_iconCarrier">
              <path
                d="M15.5777 3.38197L17.5777 4.43152C19.7294 5.56066 20.8052 6.12523 21.4026 7.13974C22 8.15425 22 9.41667 22 11.9415V12.0585C22 14.5833 22 15.8458 21.4026 16.8603C20.8052 17.8748 19.7294 18.4393 17.5777 19.5685L15.5777 20.618C13.8221 21.5393 12.9443 22 12 22C11.0557 22 10.1779 21.5393 8.42229 20.618L6.42229 19.5685C4.27063 18.4393 3.19479 17.8748 2.5974 16.8603C2 15.8458 2 14.5833 2 12.0585V11.9415C2 9.41667 2 8.15425 2.5974 7.13974C3.19479 6.12523 4.27063 5.56066 6.42229 4.43152L8.42229 3.38197C10.1779 2.46066 11.0557 2 12 2C12.9443 2 13.8221 2.46066 15.5777 3.38197Z"
                stroke="#1C274C"
                strokeWidth={1.5}
                strokeLinecap="round"
              ></path>
              <path
                opacity={0.5}
                d="M21 7.5L17 9.5M12 12L3 7.5M12 12V21.5M12 12C12 12 14.7426 10.6287 16.5 9.75C16.6953 9.65237 17 9.5 17 9.5M17 9.5V13M17 9.5L7.5 4.5"
                stroke="#1C274C"
                strokeWidth={1.5}
                strokeLinecap="round"
              ></path>
            </g>
          </svg>{" "}
        </div>
        <div className="flex items-end justify-between mt-5">
          <div>
            <span className="text-sm text-gray-500">Orders</span>
            <h4 className="mt-2 font-bold text-gray-800 text-title-sm">
              {orderCount !== null ? orderCount.toLocaleString() : "..."}
            </h4>
          </div>
        </div>
      </div>
    </div>
  );
};
