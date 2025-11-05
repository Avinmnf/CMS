"use client";

import { useState, useEffect, useRef } from "react";
import { Calendar } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import TimePicker from "react-multi-date-picker/plugins/time_picker";
import {
  FiClock,
  FiX,
  FiPackage,
  FiUser,
  FiDollarSign,
  FiCalendar,
  FiEdit3,
  FiSave,
} from "react-icons/fi";
import { RiTimeLine, RiAlertLine } from "react-icons/ri";
import TiptapEditor from "../../components/form/editor";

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
    pending: "border-yellow-400 bg-yellow-50 text-yellow-700",
    in_progress: "border-blue-400 bg-blue-50 text-blue-700",
    completed: "border-green-400 bg-green-50 text-green-700",
    cancelled: "border-red-400 bg-red-50 text-red-700",
    out_of_time: "border-red-600 bg-red-50 text-red-900",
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
  const [isSaving, setIsSaving] = useState(false);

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
      setIsSaving(true);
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

      const res = await fetch(`/api/orders/updateOrderItem`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");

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

      await fetch("/api/orders/check-and-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
    } catch (err) {
      console.error("Failed to update item:", err);
    } finally {
      setIsSaving(false);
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
      // Only handle calendar click outside
      if (
        calendarRef.current &&
        !calendarRef.current.contains(event.target as Node)
      ) {
        setOpenCalendar(false);
      }

      // Handle modal click outside - only close modal without refreshing
      if (
        modalRef.current &&
        !modalRef.current.contains(event.target as Node) &&
        !(event.target as Element).closest("[data-prevent-close]")
      ) {
        onClose();
        event.preventDefault();
        event.stopPropagation();
      }
    };

    // Prevent body scroll when modal is open
    document.body.style.overflow = "hidden";
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.body.style.overflow = "unset";
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onClose]);
  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50 backdrop-blur-sm">
        <div className="bg-white rounded-2xl p-8 shadow-2xl" ref={modalRef}>
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
            <p className="text-gray-600">در حال بارگذاری آیتم سفارش...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50 backdrop-blur-sm">
        <div className="bg-white rounded-2xl p-8 shadow-2xl" ref={modalRef}>
          <div className="text-center">
            <RiAlertLine className="text-red-500 text-4xl mx-auto mb-4" />
            <p className="text-red-500 text-lg mb-4">
              خطا: {error || "آیتم یافت نشد"}
            </p>
            <button
              onClick={onClose}
              className="px-6 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all duration-200 shadow-lg"
            >
              بستن
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-start pt-10 pb-10 z-50 overflow-y-auto backdrop-blur-sm">
      <div
        ref={modalRef}
        className="bg-white w-full max-w-4xl rounded-2xl p-6 relative shadow-2xl max-h-[90vh] overflow-y-auto border border-gray-200"
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-200">
          <div className="flex items-center space-x-3 ">
            <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl">
              <FiPackage className="text-white text-xl" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800">
                مدیریت آیتم سفارش
              </h2>
              <p className="text-gray-500 text-sm">#{item.id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-xl transition-all duration-200"
          >
            <FiX className="text-xl" />
          </button>
        </div>

        {/* VIP Deadline Banner */}
        <div className="mb-6 relative overflow-hidden rounded-xl bg-gradient-to-r from-red-500 to-orange-500 text-white p-4 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3 space-x-reverse">
              <RiTimeLine className="text-2xl" />
              <div>
                <p className="font-semibold">مهلت VIP</p>
                <p className="text-sm opacity-90">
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
                </p>
              </div>
            </div>
            {item.delayed && (
              <span className="px-3 py-1 bg-white/20 rounded-full text-sm font-semibold backdrop-blur-sm">
                دیرکرد
              </span>
            )}
          </div>
        </div>

        {/* Order Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-xl p-4">
            <div className="flex items-center space-x-2 space-x-reverse mb-2">
              <FiUser className="text-blue-500" />
              <span className="text-sm font-semibold text-blue-700">مشتری</span>
            </div>
            <p className="text-gray-800 font-medium">
              {item.order.customerName}
            </p>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-xl p-4">
            <div className="flex items-center space-x-2 space-x-reverse mb-2">
              <FiPackage className="text-green-500" />
              <span className="text-sm font-semibold text-green-700">
                محصول
              </span>
            </div>
            <p className="text-gray-800 font-medium">
              {item.variant.product?.title}
            </p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-xl p-4">
            <div className="flex items-center space-x-2 space-x-reverse mb-2">
              <FiDollarSign className="text-purple-500" />
              <span className="text-sm font-semibold text-purple-700">
                قیمت
              </span>
            </div>
            <p className="text-gray-800 font-medium">
              {(item.finalPrice / 10).toLocaleString()} تومان
            </p>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column - Status & Controls */}
          <div className="space-y-6">
            {/* Status Cards */}
            <div className="bg-gray-50 rounded-2xl p-5 border border-gray-200">
              <h3 className="font-semibold text-gray-800 mb-4 flex items-center space-x-2 space-x-reverse">
                <FiCalendar className="text-gray-500" />
                <span>وضعیت سفارش</span>
              </h3>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">وضعیت کاربر:</span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold border-2 ${
                      ADMIN_STATUS_COLORS[item.status]
                    }`}
                  >
                    {ADMIN_STATUS_LABELS[item.status] || item.status}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">وضعیت ادمین:</span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold border-2 ${
                      ADMIN_STATUS_COLORS[item.adminStatus || "pending"]
                    }`}
                  >
                    {item.adminStatus
                      ? ADMIN_STATUS_LABELS[item.adminStatus]
                      : "—"}
                  </span>
                </div>
              </div>

              {/* Admin Status Dropdown */}
              <div className="mt-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  تغییر وضعیت ادمین:
                </label>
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
                  className={`w-full rounded-xl p-3 border-2 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 ${
                    item.status === "waiting"
                      ? "bg-gray-100 text-gray-400 cursor-not-allowed border-gray-300"
                      : "bg-white border-gray-300 text-gray-800"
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
                  <p className="text-xs text-red-500 mt-2 flex items-center space-x-1 space-x-reverse">
                    <RiAlertLine />
                    <span>کاربر هنوز مقادیر مورد نیاز را وارد نکرده است</span>
                  </p>
                )}
              </div>
            </div>

            {/* Deadline Picker */}
            <div className="bg-gray-50 rounded-2xl p-5 border border-gray-200">
              <h3 className="font-semibold text-gray-800 mb-4 flex items-center space-x-2 space-x-reverse">
                <FiClock className="text-gray-500" />
                <span>مهلت تحویل</span>
              </h3>

              {item.vipDeadline ? (
                <div className="space-y-2">
                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3">
                    <p className="text-yellow-800 text-sm font-semibold">
                      مهلت VIP فعال است
                    </p>
                    <p className="text-yellow-700 text-xs mt-1">
                      {new Intl.DateTimeFormat("fa-IR", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(new Date(item.vipDeadline))}
                    </p>
                  </div>
                  <p className="text-xs text-gray-500">
                    امکان تغییر مهلت در صورت فعال بودن مهلت VIP وجود ندارد
                  </p>
                </div>
              ) : (
                <div className="relative">
                  <button
                    onClick={() => setOpenCalendar(!openCalendar)}
                    className="flex items-center justify-between w-full bg-white border-2 border-gray-300 rounded-xl p-3 hover:border-blue-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  >
                    <div className="flex items-center space-x-2 space-x-reverse">
                      <FiCalendar className="text-gray-500" />
                      <span
                        className={
                          item.deadline ? "text-gray-800" : "text-gray-500"
                        }
                      >
                        {item.deadline
                          ? `ددلاین: ${new Date(item.deadline).toLocaleString(
                              "fa-IR"
                            )}`
                          : "انتخاب مهلت سفارش"}
                      </span>
                    </div>
                    <FiEdit3 className="text-gray-400" />
                  </button>

                  {openCalendar && (
                    <div
                      ref={calendarRef}
                      className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-2xl p-4 z-50"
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
                      <div className="flex justify-between mt-4 space-x-2 space-x-reverse">
                        <button
                          className="flex-1 px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-700 transition-all duration-200 flex items-center justify-center space-x-2 space-x-reverse disabled:opacity-50"
                          onClick={() => {
                            if (!selectedDate) return;
                            handleUpdate({
                              deadlineDate: selectedDate.toISOString(),
                            });
                            setOpenCalendar(false);
                          }}
                          disabled={!selectedDate}
                        >
                          <FiSave />
                          <span>تایید</span>
                        </button>
                        <button
                          className="flex-1 px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:from-red-600 hover:to-red-700 transition-all duration-200"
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
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Input Values & Completion Report */}
          <div className="space-y-6">
            {/* Input Values */}
            {item.inputValues.length > 0 && (
              <div className="bg-gray-50 rounded-2xl p-5 border border-gray-200">
                <h3 className="font-semibold text-gray-800 mb-4">
                  مقادیر ارسال شده
                </h3>
                <div className="space-y-3">
                  {item.inputValues.map((input) => (
                    <div
                      key={input.id}
                      className="bg-white rounded-xl p-3 border border-gray-200"
                    >
                      <div className="text-sm font-semibold text-gray-700 mb-1">
                        {input.field?.label ?? "—"}
                      </div>
                      <div className="text-gray-600 text-sm">
                        {input.value || "-"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Completion Report */}
            <div className="bg-gray-50 rounded-2xl p-5 border border-gray-200">
              <h3 className="font-semibold text-gray-800 mb-4">
                گزارش انجام کار
              </h3>
              <div className="space-y-3">
                <TiptapEditor
                  value={completionReport}
                  onChange={setCompletionReport}
                />
                <button
                  className="w-full px-4 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all duration-200 flex items-center justify-center space-x-2 space-x-reverse disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                  onClick={() => handleUpdate({ completionReport })}
                  disabled={!completionReport.trim() || isSaving}
                >
                  {isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  ) : (
                    <FiSave />
                  )}
                  <span>{isSaving ? "در حال ذخیره..." : "ذخیره گزارش"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
