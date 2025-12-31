"use client";

import { useState, useEffect, useRef } from "react";
import { Calendar } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import TimePicker from "react-multi-date-picker/plugins/time_picker";
import { calculateTotalDelay, parseDeadlineHistory, getCurrentDeadline, getOriginalDeadline } from "./deadlineHelpers";
import {
  FiClock,
  FiX,
  FiPackage,
  FiUser,
  FiDollarSign,
  FiCalendar,
  FiEdit3,
  FiSave,
  FiAlertCircle,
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
  const [notification, setNotification] = useState<{
    type: 'warning' | 'success' | 'error';
    message: string;
    show: boolean;
  }>({ type: 'warning', message: '', show: false });

  // 🟦 Calculate deadline history
  const deadlineHistory = parseDeadlineHistory(item?.deadline || null);
  const currentDeadline = getCurrentDeadline(item?.deadline || null);
  const originalDeadline = getOriginalDeadline(item?.deadline || null);
  const delayInfo = calculateTotalDelay(item?.deadline || null);
  const totalExtensions = deadlineHistory.length - 1;

  // Show notification and auto-hide after 5 seconds
  const showNotification = (type: 'warning' | 'success' | 'error', message: string) => {
    setNotification({ type, message, show: true });
    setTimeout(() => {
      setNotification(prev => ({ ...prev, show: false }));
    }, 5000);
  };

  /**
   * Check if report can be saved based on admin status
   */
  const canSaveReport = () => {
    if (!item) return false;
    
    // If admin status is completed, always allow saving
    if (item.adminStatus === 'completed') return true;
    
    // If admin status is not completed but report is being saved, show notification
    if (completionReport && completionReport.trim() !== '' && item.adminStatus !== 'completed') {
      return false;
    }
    
    return true;
  };

  /**
   * Handle saving completion report with status check
   */
  const handleSaveReport = async () => {
    if (!item) return;
    
    // Check if report has content
    if (!completionReport || completionReport.trim() === '') {
      showNotification('warning', 'لطفا گزارش انجام کار را وارد کنید');
      return;
    }
    
    // Check if admin status is completed
    if (item.adminStatus !== 'completed') {
      showNotification('warning', 'برای ذخیره گزارش، ابتدا وضعیت ادمین را به "تکمیل شده" تغییر دهید');
      return;
    }
    
    // If all conditions are met, save the report
    await handleUpdate({
      completionReport: completionReport,
    });
  };

  /**
   * Update order item
   */
  async function handleUpdate(
    options: {
      newStatus?: string;
      deadlineDate?: Date | string | null;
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
      
      // 🟦 FIX: Properly format deadline date
      if (options.deadlineDate !== undefined) {
        if (options.deadlineDate === null) {
          // Handle deadline removal
          payload.deadline = '';
        } else {
          let deadlineValue: string;
          
          if (options.deadlineDate instanceof Date) {
            // Convert Date to ISO string
            deadlineValue = options.deadlineDate.toISOString();
          } else if (typeof options.deadlineDate === 'string') {
            // Already a string, ensure it's valid
            deadlineValue = new Date(options.deadlineDate).toISOString();
          } else {
            console.error('Invalid deadline date type:', typeof options.deadlineDate);
            return;
          }
          
          payload.deadline = deadlineValue;
          console.log('📤 Sending deadline:', payload.deadline);
        }
      }
      
      if (options.startTime) {
        payload.startTime = options.startTime;
      }
  
      console.log('📦 Sending payload:', payload);
      
      const res = await fetch(`/api/orders/updateOrderItem`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
  
      const data = await res.json();
      
      // 🟦 Check for API-level errors first
      if (data.error) {
        console.error('❌ API Error:', data.error);
        showNotification('error', `خطا در بروزرسانی: ${data.error}`);
        throw new Error(typeof data.error === 'string' ? data.error : JSON.stringify(data.error));
      }
      
      // 🟦 Check for HTTP errors
      if (!res.ok) {
        showNotification('error', `خطا در بروزرسانی: ${res.statusText}`);
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }
      
      // 🟦 Get the updated item
      const updatedItem = data.item;
      if (!updatedItem) {
        showNotification('error', 'خطا در دریافت داده‌های به‌روز شده');
        throw new Error("No item returned from server");
      }
  
      console.log('✅ Update successful:', updatedItem);
      
      // Update state with the new deadline history
      setItem((prev) =>
        prev
          ? {
              ...prev,
              adminStatus: updatedItem.adminStatus ?? prev.adminStatus,
              completionTime: updatedItem.completionTime ?? prev.completionTime,
              deadline: updatedItem.deadline ?? prev.deadline,
              startTime: updatedItem.startTime ?? prev.startTime,
              completionReport: updatedItem.completionReport ?? prev.completionReport,
              delayed: updatedItem.delayed ?? prev.delayed,
            }
          : null
      );
  
      // 🟦 Update the selected date to match the new deadline
      const newCurrentDeadline = getCurrentDeadline(updatedItem.deadline);
      if (newCurrentDeadline) {
        setSelectedDate(new Date(newCurrentDeadline));
      }
  
      // Show success notification
      if (options.completionReport) {
        showNotification('success', 'گزارش با موفقیت ذخیره شد');
      } else {
        showNotification('success', 'تغییرات با موفقیت ذخیره شد');
      }
  
      // Optionally refresh the entire order status
      try {
        await fetch("/api/orders/check-and-complete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId }),
        });
      } catch (err) {
        console.error("⚠️ Failed to check order completion:", err);
      }
      
    } catch (err) {
      console.error("❌ Failed to update item:", err);
      showNotification('error', `خطا در بروزرسانی: ${err instanceof Error ? err.message : 'خطای ناشناخته'}`);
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

  // Notification component
  const Notification = () => {
    if (!notification.show) return null;

    const bgColor = {
      warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
      success: 'bg-green-50 border-green-200 text-green-800',
      error: 'bg-red-50 border-red-200 text-red-800',
    }[notification.type];

    const iconColor = {
      warning: 'text-yellow-500',
      success: 'text-green-500',
      error: 'text-red-500',
    }[notification.type];

    return (
      <div className={`fixed top-4 left-1/2 transform -translate-x-1/2 z-[100] rounded-xl p-4 border shadow-lg max-w-md ${bgColor} transition-all duration-300`}>
        <div className="flex items-center space-x-2 space-x-reverse">
          <FiAlertCircle className={`text-xl ${iconColor}`} />
          <p className="font-medium">{notification.message}</p>
          <button
            onClick={() => setNotification(prev => ({ ...prev, show: false }))}
            className="mr-2 text-gray-500 hover:text-gray-700"
          >
            <FiX />
          </button>
        </div>
      </div>
    );
  };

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
    <>
      <Notification />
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
          <div className="mb-6 relative overflow-hidden rounded-xl bg-red-400 text-white p-4 shadow-lg">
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
            <div className="border border-blue-200 rounded-xl p-4">
              <div className="flex items-center gap-x-1  mb-2">
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
                  <g
                    id="SVGRepo_tracerCarrier"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  ></g>
                  <g id="SVGRepo_iconCarrier">
                    {" "}
                    <path
                      fill-rule="evenodd"
                      clip-rule="evenodd"
                      d="M12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4ZM14 8C14 6.9 13.1 6 12 6C10.9 6 10 6.9 10 8C10 9.1 10.9 10 12 10C13.1 10 14 9.1 14 8ZM18 18C17.8 17.29 14.7 16 12 16C9.31 16 6.23 17.28 6 18H18ZM4 18C4 15.34 9.33 14 12 14C14.67 14 20 15.34 20 18V20H4V18Z"
                      fill="#000000"
                    ></path>{" "}
                  </g>
                </svg>{" "}
                <span className="text-sm font-semibold text-gray-700">مشتری</span>
              </div>
              <p className="text-gray-500 font-medium">
                {item.order.customerName}
              </p>
            </div>

            <div className=" border border-green-200 rounded-xl p-4">
              <div className="flex items-center gap-x-1  mb-2">
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 32 32"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="#000000"
                >
                  <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
                  <g
                    id="SVGRepo_tracerCarrier"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  ></g>
                  <g id="SVGRepo_iconCarrier">
                    {" "}
                    <g fill="none" fill-rule="evenodd">
                      {" "}
                      <path d="m0 0h32v32h-32z"></path>{" "}
                      <path
                        d="m19 1.73205081 7.8564065 4.53589838c1.8564064 1.07179677 3 3.05255889 3 5.19615241v9.0717968c0 2.1435935-1.1435936 4.1243556-3 5.1961524l-7.8564065 4.5358984c-1.8564065 1.0717968-4.1435935 1.0717968-6 0l-7.85640646-4.5358984c-1.85640646-1.0717968-3-3.0525589-3-5.1961524v-9.0717968c0-2.14359352 1.14359354-4.12435564 3-5.19615241l7.85640646-4.53589838c1.8564065-1.07179677 4.1435935-1.07179677 6 0zm-4.791172 1.6195783-.208828.11247251-7.85640646 4.53589838c-1.17246724.67692428-1.91843145 1.89771701-1.99370617 3.2394348l-.00629383.2246668v9.0717968c0 1.3538485.68425541 2.6102689 1.80857977 3.3463176l.19142023.117784 7.85640646 4.5358984c1.1688485.674835 2.5938608.7123258 3.791172.1124725l.208828-.1124725 7.8564065-4.5358984c1.1724672-.6769243 1.9184314-1.897717 1.9937061-3.2394348l.0062939-.2246668v-9.0717968c0-1.3538485-.6842555-2.61026887-1.8085798-3.34631759l-.1914202-.11778401-7.8564065-4.53589838c-1.1688485-.67483501-2.5938608-.71232584-3.791172-.11247251zm8.8114886 8.20574889c.259282.4876385.0741624 1.0931371-.4134761 1.3524191l-5.6183556 2.9868539.0000413 6.7689186c0 .5522848-.4477152 1-1 1-.5522847 0-1-.4477152-1-1l-.0000413-6.7689186-5.61827304-2.9868539c-.48763849-.259282-.67275801-.8647806-.41347603-1.3524191.25928199-.4876385.86478067-.672758 1.35241917-.4134761l5.6793299 3.0187491 5.6794125-3.0187491c.4876385-.2592819 1.0931372-.0741624 1.3524192.4134761z"
                        fill="#000000"
                        fill-rule="nonzero"
                      ></path>{" "}
                    </g>{" "}
                  </g>
                </svg>
                <span className="text-sm font-semibold text-gray-700">محصول</span>
              </div>
              <p className="text-gray-500 font-medium">
                {item.variant.product?.title}
              </p>
            </div>

            <div className="border border-purple-200 rounded-xl p-4">
              <div className="flex items-center gap-x-1  mb-2">
                <svg
                  className="w-5 h-5"
                  fill="#000000"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
                  <g
                    id="SVGRepo_tracerCarrier"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  ></g>
                  <g id="SVGRepo_iconCarrier">
                    {" "}
                    <path d="M3,5.5 C3,4.11928813 4.11928813,3 5.5,3 L11.5,3 C11.6326082,3 11.7597852,3.05267842 11.8535534,3.14644661 L20.1564971,11.4493903 C21.2890176,12.5819108 21.2890176,14.4180892 20.1564971,15.5506097 L15.5506097,20.1564971 C14.4180892,21.2890176 12.5819108,21.2890176 11.4493903,20.1564971 L3.14644661,11.8535534 C3.05267842,11.7597852 3,11.6326082 3,11.5 L3,5.5 Z M11.2928932,4 L5.5,4 C4.67157288,4 4,4.67157288 4,5.5 L4,11.2928932 L12.1564971,19.4493903 C12.8984933,20.1913865 14.1015067,20.1913865 14.8435029,19.4493903 L19.4493903,14.8435029 C20.1913865,14.1015067 20.1913865,12.8984933 19.4493903,12.1564971 L11.2928932,4 Z M8,7 C7.44771525,7 7,7.44771525 7,8 C7,8.55228475 7.44771525,9 8,9 C8.55228475,9 9,8.55228475 9,8 C9,7.44771525 8.55228475,7 8,7 Z M8,6 C9.1045695,6 10,6.8954305 10,8 C10,9.1045695 9.1045695,10 8,10 C6.8954305,10 6,9.1045695 6,8 C6,6.8954305 6.8954305,6 8,6 Z"></path>{" "}
                  </g>
                </svg>{" "}
                <span className="text-sm font-semibold text-gray-700">قیمت</span>
              </div>
              <p className="text-gray-500 font-medium">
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
                      className={`px-3 py-1 rounded-full text-xs font-semibold border-2 ${ADMIN_STATUS_COLORS[item.status]
                        }`}
                    >
                      {ADMIN_STATUS_LABELS[item.status] || item.status}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">وضعیت ادمین:</span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold border-2 ${ADMIN_STATUS_COLORS[item.adminStatus || "pending"]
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
                    className={`w-full rounded-xl p-3 border-2 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200 ${item.status === "waiting"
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
                        <span className={item.deadline ? "text-gray-800" : "text-gray-500"}>
                          {currentDeadline
                            ? `ددلاین: ${new Date(currentDeadline).toLocaleString("fa-IR")}`
                            : "انتخاب مهلت سفارش"}
                          {totalExtensions > 0 && ` (${totalExtensions} بار تمدید)`}
                        </span>
                      </div>
                      <FiEdit3 className="text-gray-400" />
                    </button>

                    {openCalendar && (
                      <div
                        ref={calendarRef}
                        className="w-fit mt-2 bg-white border border-gray-200 rounded-xl shadow-2xl p-4 z-50"
                        onMouseDown={(e) => e.stopPropagation()}
                      >
                        <Calendar
                          calendar={persian}
                          locale={persian_fa}
                          value={selectedDate}
                          onChange={(date) => {
                            if (!date) return;
                            // 🟦 FIX: Properly convert to Date object
                            const newDate = new Date(date.toDate());
                            setSelectedDate(newDate);
                            console.log('📅 Date selected:', newDate.toISOString());
                          }}
                          plugins={[<TimePicker position="bottom" />]}
                        />
                        <div className="flex items-center justify-between mt-4 space-x-2">
                          <button
                            className="py-1 px-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-md hover:from-green-600 hover:to-green-700 transition-all duration-200 flex items-center justify-center space-x-2 space-x-reverse disabled:opacity-50"
                            onClick={() => {
                              if (!selectedDate) return;
                              handleUpdate({
                                deadlineDate: selectedDate.toISOString(),
                              });
                              setOpenCalendar(false);
                            }}
                            disabled={!selectedDate}
                          >
                            <span>تایید</span>
                          </button>
                          <button
                            className="py-1 px-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-md hover:from-red-600 hover:to-red-700 transition-all duration-200"
                            onClick={() => {
                              // 🟦 FIX: Pass null to clear deadline
                              handleUpdate({ deadlineDate: null });
                              setSelectedDate(null);
                              setOpenCalendar(false);
                            }}
                            disabled={isSaving}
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
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-gray-500">
                      {item.adminStatus !== 'completed' && (
                        <div className="flex items-center space-x-1 space-x-reverse text-yellow-600">
                          <FiAlertCircle />
                          <span>برای ذخیره گزارش، وضعیت ادمین باید "تکمیل شده" باشد</span>
                        </div>
                      )}
                    </div>
                    <button
                      className="py-2 px-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-md hover:from-green-600 hover:to-green-700 transition-all duration-200 flex items-center justify-center space-x-2 space-x-reverse disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={handleSaveReport}
                      disabled={isSaving || !completionReport.trim()}
                    >
                      <FiSave />
                      <span>{isSaving ? 'در حال ذخیره...' : 'ذخیره گزارش'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}