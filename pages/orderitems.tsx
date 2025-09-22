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
  delayed?: boolean;
  completionTime?: string;
  startTime: string;
  deadline?: string;
  order: Order;
  variant: Variant;
  completionReport: string;
  inputValues: OrderItemInputValue[];
}

const STATUS_LABELS: Record<string, string> = {
  pending: "در انتظار بررسی",
  in_progress: "در حال انجام",
  completed: "تکمیل شده",
  cancelled: "لغو شده",
  out_of_time: "مهلت گذشته",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-200 text-yellow-800",
  in_progress: "bg-blue-200 text-blue-800",
  completed: "bg-green-200 text-green-800",
  cancelled: "bg-red-200 text-red-800",
  out_of_time: "bg-red-100 text-red-700",
};

export default function OrderItemsPage() {
  const [items, setItems] = useState<OrderItem[]>([]);
  const [localAdminStatus, setLocalAdminStatus] = useState<
    Record<string, string>
  >({});
  const [completionReports, setCompletionReports] = useState<
    Record<string, string>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openCalendarId, setOpenCalendarId] = useState<string | null>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<Record<string, Date | null>>(
    {}
  );
  // Filter items based on filterStatus
  const filteredItems = items.filter((item) => {
    if (filterStatus === "delayed") return item.delayed;
    if (filterStatus) return item.adminStatus === filterStatus;
    return true; // no filter, show all
  });
  /**
   * Update order item
   * @param itemId - ID of order item
   * @param options - { newStatus?, deadlineDate?, markComplete? }
   */
  async function handleUpdate(
    itemId: string,
    options: {
      newStatus?: string;
      deadlineDate?: string;
      markComplete?: boolean;
      completionReport?: string;
      startTime?: string;
    } = {}
  ) {
    try {
      const payload: Record<string, any> = { itemId };
      if (options.newStatus) payload.adminStatus = options.newStatus;
      // Always update completionReport if provided
      if (options.completionReport !== undefined) {
        payload.completionReport = options.completionReport;
      }

      // Only set completionTime when marking complete
      if (options.markComplete) {
        payload.completionTime = new Date().toISOString();
        payload.adminStatus = options.newStatus || "completed";
      }
      if (options.deadlineDate) {
        payload.deadline = options.deadlineDate;
      }

      console.log("📤 Sending to API:", payload);

      const res = await fetch(`/api/orders/updateOrderItem`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");

      // ✅ Update state with correct fields
      setItems((prev) =>
        prev.map((it) =>
          it.id === itemId
            ? {
                ...it,
                adminStatus: data.item.adminStatus ?? it.adminStatus,
                completionTime: data.item.completionTime ?? it.completionTime,
                deadline: data.item.deadline ?? it.deadline,
                startTime: data.item.startTime ?? it.startTime,
                completionReport:
                  data.item.completionReport ?? it.completionReport,
              }
            : it
        )
      );
      await fetch("/api/orders/check-and-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: items.find((it) => it.id === itemId)?.order.id,
        }),
      });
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

        // ✅ Pre-fill local completion reports with saved values
        const reportMap: Record<string, string> = {};
        data.items.forEach((item: OrderItem) => {
          reportMap[item.id] = item.completionReport || "";
        });
        setCompletionReports(
          Object.fromEntries(
            data.items.map((item: OrderItem) => [
              item.id,
              item.completionReport || "",
            ])
          )
        );
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchItems();
  }, []);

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

  useEffect(() => {
    const statusMap: Record<string, string> = {};
    items.forEach(
      (item) => (statusMap[item.id] = item.adminStatus || "pending")
    );
    setLocalAdminStatus(statusMap);
  }, [items]);

  if (loading) return <p>در حال بارگذاری سفارشات...</p>;
  if (error) return <p className="text-red-500">خطا: {error}</p>;
  if (items.length === 0) return <p>هیچ سفارشی یافت نشد</p>;

  const groupOrders = (orderItems: OrderItem[]) => {
    const ordersMap = orderItems.reduce((acc, item) => {
      if (!acc[item.order.id])
        acc[item.order.id] = { order: item.order, items: [] };
      acc[item.order.id].items.push(item);
      return acc;
    }, {} as Record<string, { order: Order; items: OrderItem[] }>);

    return Object.values(ordersMap);
  };
  const normalGroupedOrders = groupOrders(
    filteredItems.filter((item) => !item.delayed)
  );
  const delayedGroupedOrders = groupOrders(
    filteredItems.filter((item) => item.delayed)
  );

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <h1 className="text-3xl font-bold mb-4">همه سفارشات</h1>

        {/* Filter buttons */}
        <div className="flex gap-2 mb-4 flex-wrap">
          <button
            className={`px-3 py-1 rounded ${
              filterStatus === null
                ? "bg-blue-500 text-white"
                : "bg-gray-200 text-gray-800"
            }`}
            onClick={() => setFilterStatus(null)}
          >
            همه
          </button>
          {Object.entries(STATUS_LABELS).map(([key, label]) => (
            <button
              key={key}
              className={`px-3 py-1 rounded ${
                filterStatus === key
                  ? "bg-blue-500 text-white"
                  : "bg-gray-200 text-gray-800"
              }`}
              onClick={() => setFilterStatus(key)}
            >
              {label}
            </button>
          ))}
          <button
            className={`px-3 py-1 rounded ${
              filterStatus === "delayed"
                ? "bg-red-500 text-white"
                : "bg-gray-200 text-gray-800"
            }`}
            onClick={() => setFilterStatus("delayed")}
          >
            سفارشات دیرکرد
          </button>
        </div>
        {/* Normal orders */}
        {normalGroupedOrders.map(({ order, items }) => (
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

                  {item.inputValues.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <p className="font-semibold">مقادیر ارسال شده:</p>
                      {item.inputValues.map((input) => (
                        <div key={input.id}>
                          <strong>{input.field?.label ?? "—"}</strong>:{" "}
                          {input.value || "—"}
                        </div>
                      ))}
                    </div>
                  )}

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
                  <div className="flex flex-col gap-1">
                    <select
                      value={localAdminStatus[item.id] || "pending"}
                      onChange={(e) => {
                        const newStatus = e.target.value;
                        setLocalAdminStatus((prev) => ({
                          ...prev,
                          [item.id]: newStatus,
                        }));

                        handleUpdate(item.id, {
                          newStatus,
                          ...(newStatus === "completed" && {
                            completionReport: completionReports[item.id] || "",
                            markComplete: true,
                          }),
                          ...(newStatus === "in_progress" && {
                            startTime: new Date().toISOString(),
                          }),
                        });
                      }}
                      className={`border rounded-md p-2 w-full focus:outline-none focus:ring-2 focus:ring-blue-400 
      ${
        item.status === "waiting"
          ? "bg-gray-100 text-gray-400 cursor-not-allowed"
          : ""
      }`}
                      disabled={item.status === "waiting"}
                    >
                      {Object.entries(STATUS_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>

                    {item.status === "waiting" && (
                      <p className="text-xs text-red-500">
                        کاربر هنوز مقادیر مورد نیاز را وارد نکرده است — امکان
                        تغییر وضعیت وجود ندارد.
                      </p>
                    )}
                  </div>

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
                    {item.deadline
                      ? `ددلاین: ${new Date(item.deadline).toLocaleString(
                          "fa-IR"
                        )}`
                      : "انتخاب مهلت سفارش"}
                  </button>

                  {/* Floating calendar */}
                  {openCalendarId === item.id && (
                    <div
                      ref={calendarRef}
                      className="absolute top-12 left-0 z-50 bg-white border rounded-md shadow-lg p-4"
                      onMouseDown={(e) => e.stopPropagation()}
                    >
                      <Calendar
                        calendar={persian}
                        locale={persian_fa}
                        value={
                          selectedDate[item.id] ||
                          (item.deadline ? new Date(item.deadline) : null)
                        }
                        onChange={(date) => {
                          if (!date) return;
                          setSelectedDate((prev) => ({
                            ...prev,
                            [item.id]: date.toDate(),
                          }));
                        }}
                        plugins={[<TimePicker position="bottom" />]}
                      />
                      <div className="flex justify-between mt-2">
                        <button
                          className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600"
                          onClick={() => {
                            const date = selectedDate[item.id];
                            if (!date) return;
                            handleUpdate(item.id, {
                              deadlineDate: date.toISOString(),
                            });
                            setOpenCalendarId(null);
                          }}
                        >
                          تایید
                        </button>
                        <button
                          className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                          onClick={() => {
                            handleUpdate(item.id, { deadlineDate: "" });
                            setSelectedDate((prev) => ({
                              ...prev,
                              [item.id]: null,
                            }));
                            setOpenCalendarId(null);
                          }}
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Show textarea if admin chooses to complete */}
                  <div className="mt-2 space-y-2">
                    <textarea
                      placeholder="گزارش انجام کار را وارد کنید..."
                      value={completionReports[item.id] || ""}
                      onChange={(e) =>
                        setCompletionReports((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      className="w-full border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                    <button
                      className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600"
                      onClick={() =>
                        handleUpdate(item.id, {
                          completionReport: completionReports[item.id] || "", // ✅ Only save report
                        })
                      }
                      disabled={!completionReports[item.id]?.trim()}
                    >
                      ذخیره گزارش
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Delayed orders */}
        {delayedGroupedOrders.length > 0 && (
          <div className="mt-8">
            <h2 className="text-2xl font-semibold mb-2 text-red-600">
              سفارشات دیرکرد
            </h2>
            {delayedGroupedOrders.map(({ order, items }) => (
              <div
                key={order.id}
                className="border rounded-xl bg-red-50 border-red-300 shadow transition-shadow p-6 space-y-4 my-6"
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
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 border rounded-lg bg-red-50 border-red-300 transition-colors space-y-2 relative"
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
                        مهلت سفارش:{" "}
                        <span className="px-2 py-1 rounded-full text-sm font-semibold bg-gray-100 text-gray-800">
                          {item.deadline
                            ? new Date(item.deadline).toLocaleString("fa-IR")
                            : "—"}
                        </span>
                      </p>

                      <p>
                        وضعیت ادمین:{" "}
                        <span
                          className={`px-2 py-1 rounded-full text-sm font-semibold ${
                            STATUS_COLORS[item.adminStatus || "pending"]
                          }`}
                        >
                          {item.adminStatus
                            ? STATUS_LABELS[item.adminStatus]
                            : "—"}
                        </span>
                      </p>

                      {/* Admin dropdown */}
                      <select
                        value={localAdminStatus[item.id] || "pending"}
                        onChange={(e) => {
                          const newStatus = e.target.value;

                          // ✅ Check for completionReport before sending to API
                          if (
                            newStatus === "completed" &&
                            !completionReports[item.id]?.trim()
                          ) {
                            alert(
                              "قبل از تکمیل، گزارش انجام کار را وارد کنید."
                            );
                            return; // Don't call handleUpdate
                          }

                          setLocalAdminStatus((prev) => ({
                            ...prev,
                            [item.id]: newStatus,
                          }));

                          handleUpdate(item.id, {
                            newStatus,
                            ...(newStatus === "completed" && {
                              completionReport: completionReports[item.id],
                              markComplete: true, // ✅ include completionTime in payload
                            }),
                          });
                        }}
                        className="border rounded-md p-2 w-full focus:outline-none focus:ring-2 focus:ring-blue-400"
                      >
                        {Object.entries(STATUS_LABELS).map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                      {/* Report textarea – same as normal orders */}
                      <div className="space-y-2">
                        <textarea
                          placeholder="گزارش انجام کار را وارد کنید..."
                          value={completionReports[item.id] || ""}
                          onChange={(e) =>
                            setCompletionReports((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          className="w-full border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />
                        <button
                          className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600"
                          onClick={() =>
                            handleUpdate(item.id, {
                              completionReport:
                                completionReports[item.id] || "", // only save report
                            })
                          }
                          disabled={!completionReports[item.id]?.trim()}
                        >
                          ذخیره گزارش
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
