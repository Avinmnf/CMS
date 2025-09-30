"use client";

import { useState, useEffect, useRef } from "react";
import { Calendar } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import TimePicker from "react-multi-date-picker/plugins/time_picker";
import { FiClock } from "react-icons/fi";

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
  vipDeadline: string;
  order: Order;
  variant: Variant;
  completionReport: string;
  inputValues: OrderItemInputValue[];
  appliedDiscount?: { id: string; percentage: number } | null;
  appliedCoupon?: {
    id: string;
    code: string;
    discountPercentage: number;
  } | null;
}

type Order = {
  id: string;
  customerName: string;
  customerPhone: string;
  address: string;
  subtotal: number;
  discountTotal: number;
  totalPrice: number;
  status: string;
  vipDeadline: string;
  createdAt: string;
  coupon?: { id: string; code: string; discountPercentage: number } | null;
  items: OrderItem[];
};

interface OrderItemsModalProps {
  orderId: string;
  itemId: string;
  onClose: () => void;
}

export default function OrderItemsModal({
  orderId,
  itemId,
  onClose,
}: OrderItemsModalProps) {
  const ADMIN_STATUS_LABELS: Record<string, string> = {
    pending: "در انتظار",
    in_progress: "در حال پردازش",
    completed: "تکمیل شده",
    cancelled: "لغو شده",
    out_of_time: "مهلت گذشته",
  };
  const ADMIN_STATUS_COLORS: Record<string, string> = {
    pending: "text-yellow-700 bg-yellow-100",
    in_progress: "text-blue-700 bg-blue-100",
    completed: "text-green-700 bg-green-100",
    cancelled: "text-red-700 bg-red-100",
    out_of_time: "text-red-900 bg-red-100",
  };

  const [item, setItem] = useState<OrderItem | null>(null);
  const [localAdminStatus, setLocalAdminStatus] = useState<string>("");
  const [completionReport, setCompletionReport] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openCalendar, setOpenCalendar] = useState<boolean>(false);
  const calendarRef = useRef<HTMLDivElement>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  /**
   * Update order item
   */
  async function handleUpdate(
    options: {
      newStatus?: string;
      deadlineDate?: string;
      markComplete?: boolean;
      completionReport?: string;
      startTime?: string;
    } = {}
  ) {
    if (!item) return;

    try {
      const payload: Record<string, any> = { itemId: item.id };
      if (options.newStatus) payload.adminStatus = options.newStatus;
      if (options.completionReport !== undefined) {
        payload.completionReport = options.completionReport;
      }

      if (options.markComplete) {
        payload.completionTime = new Date().toISOString();
        payload.adminStatus = options.newStatus || "completed";
      }
      if (options.deadlineDate) {
        payload.deadline = options.deadlineDate;
      }
      if (options.startTime) {
        payload.startTime = options.startTime;
      }

      console.log("📤 Sending to API:", payload);

      const res = await fetch(`/api/orders/updateOrderItem`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");

      // Update the item with new data
      setItem((prev) =>
        prev
          ? {
              ...prev,
              adminStatus: data.item.adminStatus ?? prev.adminStatus,
              completionTime: data.item.completionTime ?? prev.completionTime,
              deadline: data.item.deadline ?? prev.deadline,
              startTime: data.item.startTime ?? prev.startTime,
              completionReport:
                data.item.completionReport ?? prev.completionReport,
            }
          : null
      );

      // Check if order should be completed
      await fetch("/api/orders/check-and-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
    } catch (err) {
      console.error("Failed to update item:", err);
    }
  }

  useEffect(() => {
    const fetchItem = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(
          `/api/orders/orderitems?orderId=${orderId}&itemId=${itemId}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        // Find the specific item from the response
        const foundItem = data.items?.find(
          (item: OrderItem) => item.id === itemId
        );
        if (!foundItem) throw new Error("آیتم مورد نظر یافت نشد");

        setItem(foundItem);
        setLocalAdminStatus(foundItem.adminStatus || "pending");
        setCompletionReport(foundItem.completionReport || "");
        setSelectedDate(
          foundItem.deadline ? new Date(foundItem.deadline) : null
        );
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchItem();
  }, [orderId, itemId]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Handle calendar click outside
      if (
        calendarRef.current &&
        !calendarRef.current.contains(event.target as Node)
      ) {
        setOpenCalendar(false);
      }

      // Handle modal click outside
      if (
        modalRef.current &&
        !modalRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);
  console.log("Item object in VIP component:", item);

  if (loading) {
    console.log("Item object in VIP component:", item);

    return (
      <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
        <div className="bg-white rounded-xl p-8" ref={modalRef}>
          <p>در حال بارگذاری آیتم سفارش...</p>
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
        <div className="bg-white rounded-xl p-8" ref={modalRef}>
          <p className="text-red-500">خطا: {error || "آیتم یافت نشد"}</p>
          <button
            onClick={onClose}
            className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            بستن
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-start pt-10 pb-10 z-50 overflow-y-auto">
      <div
        ref={modalRef}
        className="bg-white w-full max-w-3xl rounded-xl p-6 relative shadow-lg max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-6 pb-4 border-b">
          <h2 className="text-2xl font-bold">مدیریت آیتم سفارش</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-800 text-2xl p-2 rounded-full hover:bg-gray-100"
          >
            ✕
          </button>
        </div>

        {/* Order Info */}
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <div className="flex justify-between">
            <p>
              <strong>شناسه سفارش:</strong> #{item.id}
            </p>
            <p>
              <strong>نام کاربر: </strong>
              {item.order.customerName}
            </p>
          </div>
          <p>
            <strong>محصول:</strong> {item.variant.product?.title}
          </p>
          <div className="space-y-2"></div>
        </div>
        <div className="flex items-center gap-2 border rounded-md p-3 bg-red-50 mb-6 mt-1 shadow-inner">
          <FiClock className="text-xl text-red-500" />
          <span className="text-base font-bold text-red-700">
            {item.vipDeadline
              ? new Intl.DateTimeFormat("fa-IR", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  weekday: "long",
                  hour: "2-digit",
                  minute: "2-digit",
                }).format(new Date(item.vipDeadline))
              : "مهلت VIP تعیین نشده"}
          </span>
        </div>

        {/* Item Details */}
        <div
          className={`p-4 border rounded-lg space-y-3 ${
            item.delayed ? "bg-red-50 border-red-200" : "bg-gray-50"
          }`}
        >
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4 border-b pb-2">
            <div>
              <p className="font-semibold">تعداد:</p>
              <p>{item.quantity}</p>
            </div>
            <div>
              <p className="font-semibold">قیمت نهایی:</p>
              <p>{item.finalPrice.toLocaleString()} تومان</p>
            </div>
          </div>

          {/* Status Display */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600">وضعیت کاربر:</p>
              <span
                className={`px-2 py-1 rounded-full text-xs font-semibold ${
                  ADMIN_STATUS_COLORS[item.status] ||
                  "bg-gray-200 text-gray-800"
                }`}
              >
                {ADMIN_STATUS_LABELS[item.status] || item.status}
              </span>
            </div>

            <div>
              <p className="text-sm text-gray-600">وضعیت ادمین:</p>
              <span
                className={`px-2 py-1 rounded-full text-xs font-semibold ${
                  ADMIN_STATUS_COLORS[item.adminStatus || "pending"]
                }`}
              >
                {item.adminStatus ? ADMIN_STATUS_LABELS[item.adminStatus] : "—"}
              </span>
            </div>
          </div>

          {/* Input Values */}
          {item.inputValues.length > 0 && (
            <div className="mt-2 space-y-1 bg-gray-200 rounded-2xl p-4">
              <div className="flex">
                <p className="font-semibold text-sm">مقادیر ارسال شده</p>
              </div>
              {item.inputValues.map((input) => (
                <div key={input.id} className="text-sm">
                  <strong>{input.field?.label ?? "—"}</strong>:
                  {input.value || "-"}
                </div>
              ))}
            </div>
          )}

          {/* Admin Status Dropdown */}
          <div className="flex flex-col gap-1">
            <label className="font-semibold text-sm">تغییر وضعیت ادمین:</label>
            <select
              value={localAdminStatus}
              onChange={(e) => {
                const newStatus = e.target.value;
                setLocalAdminStatus(newStatus);

                handleUpdate({
                  newStatus,
                  ...(newStatus === "completed" && {
                    completionReport: completionReport || "",
                    markComplete: true,
                  }),
                  ...(newStatus === "in_progress" && {
                    startTime: new Date().toISOString(),
                  }),
                });
              }}
              className={`border rounded-md p-2 w-full focus:outline-none focus:ring-2 focus:ring-blue-400 ${
                item.status === "waiting"
                  ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                  : ""
              }`}
              disabled={item.status === "waiting"}
            >
              {Object.entries(ADMIN_STATUS_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>

            {item.status === "waiting" && (
              <p className="text-xs text-red-500">
                کاربر هنوز مقادیر مورد نیاز را وارد نکرده است
              </p>
            )}
          </div>

          {/* Deadline Picker */}
          <div className="relative mt-4">
            <label className="font-semibold text-sm">مهلت تحویل:</label>

            {item.vipDeadline ? (
              // Show VIP deadline and block editing
              <div className="flex flex-col gap-1 mt-1">
                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-md text-sm">
                  مهلت VIP:{" "}
                  {new Intl.DateTimeFormat("fa-IR", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(item.vipDeadline))}
                </span>
                <span className="text-xs text-red-500">
                  نمی‌توانید مهلت را تغییر دهید زیرا مهلت VIP تعیین شده است.
                </span>
              </div>
            ) : (
              // Regular calendar button if no VIP deadline
              <>
                <button
                  onClick={() => setOpenCalendar(!openCalendar)}
                  className="flex items-center gap-2 border rounded-md p-2 w-full justify-start focus:outline-none focus:ring-2 focus:ring-blue-400 mt-1"
                >
                  <FiClock className="text-xl" />
                  {item.deadline
                    ? `ددلاین: ${new Date(item.deadline).toLocaleString(
                        "fa-IR"
                      )}`
                    : "انتخاب مهلت سفارش"}
                </button>

                {/* Calendar Popup */}
                {openCalendar && (
                  <div
                    ref={calendarRef}
                    className="absolute bg-white border rounded-md shadow-lg p-4 mt-1 z-50"
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    <Calendar
                      calendar={persian}
                      locale={persian_fa}
                      value={
                        selectedDate ||
                        (item.deadline ? new Date(item.deadline) : null)
                      }
                      onChange={(date) => {
                        if (!date) return;
                        setSelectedDate(date.toDate());
                      }}
                      plugins={[<TimePicker position="bottom" />]}
                    />
                    <div className="flex justify-between mt-2">
                      <button
                        className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600"
                        onClick={() => {
                          if (!selectedDate) return;
                          handleUpdate({
                            deadlineDate: selectedDate.toISOString(),
                          });
                          setOpenCalendar(false);
                        }}
                      >
                        تایید
                      </button>
                      <button
                        className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                        onClick={() => {
                          handleUpdate({ deadlineDate: "" });
                          setSelectedDate(null);
                          setOpenCalendar(false);
                        }}
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Completion Report */}
          <div className="space-y-2">
            <label className="font-semibold text-sm">گزارش انجام کار:</label>
            <textarea
              placeholder="گزارش انجام کار را وارد کنید..."
              value={completionReport}
              onChange={(e) => setCompletionReport(e.target.value)}
              className="w-full border rounded-md p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              rows={4}
            />
            <button
              className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-sm disabled:bg-gray-400 disabled:cursor-not-allowed"
              onClick={() => handleUpdate({ completionReport })}
              disabled={!completionReport.trim()}
            >
              ذخیره گزارش
            </button>
          </div>

          {/* Delayed Badge */}
          {item.delayed && (
            <div className="absolute -top-2 -right-2">
              <span className="px-2 py-1 bg-red-500 text-white text-xs rounded-full">
                دیرکرد
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
