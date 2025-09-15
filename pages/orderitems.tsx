"use client";

import { useState, useEffect, useRef } from "react";
import AdminLayout from "@/layout/AdminLayout";
import { Calendar } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import TimePicker from "react-multi-date-picker/plugins/time_picker";
import { FiClock } from "react-icons/fi"; // clock icon

interface OrderItemInputValue {
  id: string;
  field: { label: string };
  value: string;
}

interface AttributeValue {
  value: string;
  attribute: { name: string };
}

interface Variant {
  product: { id: string; title: string };
  attributeValues: AttributeValue[];
}

interface Order {
  id: string;
  customerName: string;
  status: string;
  totalPrice: number;
}

interface OrderItem {
  id: string;
  quantity: number;
  originalPrice: number;
  finalPrice: number;
  status: string;
  adminStatus?: string;
  completionTime?: string;
  order: Order;
  variant: Variant;
  inputValues: OrderItemInputValue[];
}

const STATUS_LABELS: Record<string, string> = {
  pending: "در انتظار بررسی",
  in_progress: "در حال انجام",
  completed: "تکمیل شده",
  cancelled: "لغو شده",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-200 text-yellow-800",
  in_progress: "bg-blue-200 text-blue-800",
  completed: "bg-green-200 text-green-800",
  cancelled: "bg-red-200 text-red-800",
};

export default function OrderItemsPage() {
  const [items, setItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openCalendarId, setOpenCalendarId] = useState<string | null>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  async function handleUpdate(
    itemId: string,
    newStatus?: string,
    newTime?: string
  ) {
    try {
      const res = await fetch(`/api/orders/updateOrderItem`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId,
          adminStatus: newStatus,
          completionTime: newTime,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");

      setItems((prev) =>
        prev.map((it) =>
          it.id === itemId
            ? {
                ...it,
                adminStatus: data.item.adminStatus,
                completionTime: data.item.completionTime,
              }
            : it
        )
      );
    } catch (err) {
      console.error("Failed to update item:", err);
    }
  }

  useEffect(() => {
    const fetchItems = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`/api/orders/orderitems`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setItems(data.items || []);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchItems();
  }, []);

  // Close calendar if clicked outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        calendarRef.current &&
        !calendarRef.current.contains(event.target as Node)
      ) {
        setOpenCalendarId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (loading) return <p>در حال بارگذاری سفارشات...</p>;
  if (error) return <p className="text-red-500">خطا: {error}</p>;
  if (items.length === 0) return <p>هیچ سفارشی یافت نشد</p>;

  const ordersMap = items.reduce((acc, item) => {
    if (!acc[item.order.id])
      acc[item.order.id] = { order: item.order, items: [] };
    acc[item.order.id].items.push(item);
    return acc;
  }, {} as Record<string, { order: Order; items: OrderItem[] }>);

  const groupedOrders = Object.values(ordersMap);

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <h1 className="text-3xl font-bold mb-4">همه سفارشات</h1>

        {groupedOrders.map(({ order, items }) => (
          <div
            key={order.id}
            className="border rounded-xl bg-white shadow hover:shadow-lg transition-shadow p-6 space-y-4"
          >
            <h2 className="text-xl font-semibold mb-2 flex justify-between items-center">
              <span>
                سفارش #{order.id} - {order.customerName}
              </span>
              <span className="text-gray-500 text-sm">
                مبلغ کل: {order.totalPrice.toLocaleString()} تومان
              </span>
            </h2>

            <div
              className={`grid gap-4 relative ${
                items.length === 1 ? "grid-cols-1" : "md:grid-cols-2"
              }`}
            >
              {" "}
              {items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 border rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors space-y-2 relative"
                >
                  <p>تعداد: {item.quantity}</p>
                  <p>
                    وضعیت کاربر:{" "}
                    <span
                      className={`px-2 py-1 rounded-full text-sm font-semibold ${
                        STATUS_COLORS[item.status] ||
                        "bg-gray-200 text-gray-800"
                      }`}
                    >
                      {STATUS_LABELS[item.status] || item.status}
                    </span>
                  </p>
                  <p>
                    وضعیت ادمین:{" "}
                    <span
                      className={`px-2 py-1 rounded-full text-sm font-semibold ${
                        STATUS_COLORS[item.adminStatus || "pending"]
                      }`}
                    >
                      {item.adminStatus ? STATUS_LABELS[item.adminStatus] : "—"}
                    </span>
                  </p>

                  {/* Admin status dropdown */}
                  <select
                    value={item.adminStatus || "pending"}
                    onChange={(e) => handleUpdate(item.id, e.target.value)}
                    className="border rounded-md p-2 w-full focus:outline-none focus:ring-2 focus:ring-blue-400"
                  >
                    {Object.entries(STATUS_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>

                  {/* Clock button */}
                  <button
                    onClick={() =>
                      setOpenCalendarId(
                        openCalendarId === item.id ? null : item.id
                      )
                    }
                    className="flex items-center gap-2 border rounded-md p-2 w-full justify-start focus:outline-none focus:ring-2 focus:ring-blue-400"
                  >
                    <FiClock className="text-xl" />
                    {item.completionTime
                      ? `زمان تکمیل: ${new Date(
                          item.completionTime
                        ).toLocaleString("fa-IR")}`
                      : "انتخاب زمان تکمیل"}
                  </button>

                  {/* Floating calendar */}
                  {openCalendarId === item.id && (
                    <div
                      ref={calendarRef}
                      className="absolute top-12 left-0 z-50 bg-white border rounded-md shadow-lg p-2"
                    >
                      <Calendar
                        calendar={persian}
                        locale={persian_fa}
                        value={
                          item.completionTime
                            ? new Date(item.completionTime)
                            : null
                        }
                        onChange={(date) => {
                          if (!date) return;
                          handleUpdate(
                            item.id,
                            undefined,
                            date.toDate().toISOString()
                          );
                          setOpenCalendarId(null);
                        }}
                        plugins={[<TimePicker position="bottom" />]}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}
