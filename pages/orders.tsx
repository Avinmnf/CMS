import { useEffect, useState } from "react";
import AdminLayout from "@/layout/AdminLayout";
import OrderItemsModal from "@/components/orders/OrderItemModal";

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
  vipDeadline?: string;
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
  createdAt: string;
  coupon?: { id: string; code: string; discountPercentage: number } | null;
  items: OrderItem[];
};

type GroupedOrders = {
  customerName: string;
  customerPhone: string;
  orders: Order[];
  allItems: OrderItem[];
};

const statusOptions = [
  "pending",
  "processing",
  "completed",
  "cancelled",
  "not_payed",
  "vip",
];
const statusLabels: Record<string, string> = {
  pending: "در انتظار",
  processing: "در حال پردازش",
  completed: "تکمیل شده",
  cancelled: "لغو شده",
  not_payed: "پرداخت نشده",
  all: "همه",
  vip: "ویژه",
};

export default function AdminOrdersPage() {
  const ADMIN_STATUS_LABELS: Record<string, string> = {
    pending: "در انتظار",
    in_progress: "در حال پردازش",
    completed: "تکمیل شده",
    cancelled: "لغو شده",
    out_of_time: "مهلت گذشته",
  };
  const ADMIN_STATUS_COLORS: Record<string, string> = {
    pending: "text-yellow-700 bg-yellow-100 border-yellow-300",
    in_progress: "text-blue-700 bg-blue-100 border-blue-300",
    completed: "text-green-700 bg-green-100 border-green-300",
    cancelled: "text-red-700 bg-red-100 border-red-300",
    out_of_time: "text-red-900 bg-red-100 border-red-400",
  };

  const [statusGroups, setStatusGroups] = useState<
    Record<string, GroupedOrders[]>
  >({});
  const [selectedOrderItem, setSelectedOrderItem] = useState<{
    orderId: string;
    itemId: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");

  async function fetchOrders() {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/useorders`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "خطا در دریافت سفارشات");

      const orders: Order[] = Array.isArray(json.orders)
        ? json.orders
        : Array.isArray(json)
        ? json
        : [];

      const statusMap: Record<string, Map<string, GroupedOrders>> = {
        pending: new Map(),
        processing: new Map(),
        completed: new Map(),
        cancelled: new Map(),
        not_payed: new Map(),
      };

      orders.forEach((order) => {
        const key = order.customerName + "|" + order.customerPhone;
        const status = order.status;
        if (!statusMap[status]) return;

        if (!statusMap[status].has(key)) {
          statusMap[status].set(key, {
            customerName: order.customerName,
            customerPhone: order.customerPhone,
            orders: [],
            allItems: [],
          });
        }
        const group = statusMap[status].get(key)!;
        group.orders.push(order);
        group.allItems.push(...(order.items || []));
      });

      const newStatusGroups: Record<string, GroupedOrders[]> = {};
      Object.entries(statusMap).forEach(([status, map]) => {
        newStatusGroups[status] = Array.from(map.values());
      });

      const allGroups = Object.values(newStatusGroups).flat();
      const vipGroups = allGroups
        .map((group) => {
          const vipOrders = group.orders.filter((order) =>
            order.items.some((item) => item.vipDeadline)
          );
          if (vipOrders.length > 0) {
            return { ...group, orders: vipOrders };
          }
          return null;
        })
        .filter(Boolean) as GroupedOrders[];

      newStatusGroups["vip"] = vipGroups;
      // --- END ADD ---

      setStatusGroups(newStatusGroups);
      setError(null);
    } catch (err: any) {
      setError(err.message);
      setStatusGroups({});
    } finally {
      setLoading(false);
    }
  }
  async function handleBulkDeleteOrderItems() {
    if (
      !confirm(
        "آیا مطمئن هستید که می‌خواهید تمام آیتم‌های سفارش را حذف کنید؟ این عملیات قابل بازگشت نیست!"
      )
    )
      return;

    try {
      setLoading(true);
      const res = await fetch("/api/orders/delete-orderitems", {
        method: "POST",
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "خطا در حذف آیتم‌ها");

      alert(`تعداد ${data.deletedIds.length} آیتم حذف شد.`);
      fetchOrders(); // refresh orders
    } catch (err: any) {
      alert("خطا: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function deleteAllOrders() {
    if (
      !confirm(
        "آیا مطمئن هستید که می‌خواهید همه سفارش‌ها را حذف کنید؟ این عملیات غیرقابل بازگشت است!"
      )
    ) {
      return;
    }

    try {
      const res = await fetch("/api/orders/delete-orders", {
        method: "POST",
      });

      const data = await res.json();

      if (!res.ok) {
        alert("خطا در حذف سفارش‌ها: " + (data.error || "نامشخص"));
        return;
      }

      alert(data.message);
      // Refresh the orders list after deletion
      fetchOrders();
    } catch (error: any) {
      console.error(error);
      alert("خطا در اتصال به سرور: " + error.message);
    }
  }

  async function handleStatusChange(orderId: string, newStatus: string) {
    setUpdatingOrderId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: orderId, status: newStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "خطا در بروزرسانی سفارش");
      fetchOrders();
    } catch (err: any) {
      alert("خطا در بروزرسانی وضعیت سفارش: " + err.message);
    } finally {
      setUpdatingOrderId(null);
    }
  }

  const handleOpenOrderItem = (orderId: string, itemId: string) => {
    setSelectedOrderItem({ orderId, itemId });
  };

  const handleCloseModal = () => {
    setSelectedOrderItem(null);
    fetchOrders();
  };

  const toggleOrderExpansion = (orderId: string) => {
    const newExpanded = new Set(expandedOrders);
    if (newExpanded.has(orderId)) {
      newExpanded.delete(orderId);
    } else {
      newExpanded.add(orderId);
    }
    setExpandedOrders(newExpanded);
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredStatuses =
    selectedStatus === "all" ? statusOptions : [selectedStatus];
  const filteredGroupsBySearch = (groups: GroupedOrders[], status: string) => {
    let filteredGroups = groups;

    // ✅ Filter for VIP
    if (status === "vip") {
      filteredGroups = groups
        .map((group) => {
          const vipOrders = group.orders.filter((order) =>
            order.items.some((item) => item.vipDeadline)
          );

          return vipOrders.length > 0 ? { ...group, orders: vipOrders } : null;
        })
        .filter(Boolean) as GroupedOrders[];
    }

    if (!searchQuery.trim()) return filteredGroups;

    const lowerQuery = searchQuery.toLowerCase();

    return filteredGroups
      .map((group) => {
        const filteredOrders = group.orders.filter((order) => {
          const orderMatch =
            order.id.toLowerCase().includes(lowerQuery) ||
            order.customerName.toLowerCase().includes(lowerQuery) ||
            order.customerPhone.toLowerCase().includes(lowerQuery);

          const productOrItemMatch = order.items.some((item) => {
            const productTitleMatch = item.variant?.product?.title
              ?.toLowerCase()
              .includes(lowerQuery);

            const orderItemIdMatch = item.id.toLowerCase().includes(lowerQuery);

            return productTitleMatch || orderItemIdMatch;
          });

          return orderMatch || productOrItemMatch;
        });

        return filteredOrders.length > 0
          ? { ...group, orders: filteredOrders }
          : null;
      })
      .filter(Boolean) as GroupedOrders[];
  };

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">مدیریت سفارشات</h1>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو بر اساس شناسه، نام مشتری، شماره یا محصول..."
            className="w-full md:w-1/2 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          <button
            onClick={handleBulkDeleteOrderItems}
            className="px-5 py-2.5 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors font-medium"
          >
            حذف همه آیتم‌های سفارش
          </button>

          <button
            onClick={deleteAllOrders}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            حذف همه سفارش‌ها
          </button>
        </div>

        {/* Status Filter Buttons */}
        <div className="flex flex-wrap gap-3 mb-8 p-4">
          {["all", ...statusOptions].map((status) => (
            <div key={status} className="relative">
              <button
                onClick={() => setSelectedStatus(status)}
                className={`px-5 py-2.5 rounded-lg font-medium border-2 transition-all duration-200 ${
                  selectedStatus === status
                    ? "bg-blue-600 text-white border-blue-600 shadow-md"
                    : "bg-white text-gray-700 border-gray-200 hover:border-blue-400 hover:text-blue-700"
                }`}
              >
                {statusLabels[status]}
              </button>

              {status === "vip" && (
                <svg
                  className="w-5 h-5 absolute -top-2 left-1 -translate-x-1/2 -rotate-45"
                  viewBox="0 -6 34 34"
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="#000000"
                >
                  <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
                  <g
                    id="SVGRepo_tracerCarrier"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  ></g>
                  <g id="SVGRepo_iconCarrier">
                    <defs>
                      <linearGradient
                        x1="50%"
                        y1="0%"
                        x2="50%"
                        y2="100%"
                        id="linearGradient-1"
                      >
                        <stop stopColor="#FFC923" offset="0%"></stop>
                        <stop stopColor="#FFAD41" offset="100%"></stop>
                      </linearGradient>
                    </defs>
                    <g
                      stroke="none"
                      strokeWidth="1"
                      fill="none"
                      fillRule="evenodd"
                    >
                      <g
                        transform="translate(-1513.000000, -2041.000000)"
                        fill="url(#linearGradient-1)"
                        fillRule="nonzero"
                      >
                        <g transform="translate(50.000000, 1871.000000)">
                          <path d="M1480.91651,170.219311 C1481.3389,170.433615 1481.67193,170.790192 1481.85257,171.227002 L1485.64818,180.405177 L1493.44429,170.905749 C1494.13844,170.059929 1495.39769,169.928221 1496.25688,170.61157 C1496.72686,170.98536 1497,171.548271 1497,172.143061 L1497,189.04671 C1497,190.677767 1495.65685,192 1494,192 L1466,192 C1464.34315,192 1463,190.677767 1463,189.04671 L1463,172.142612 C1463,171.055241 1463.89543,170.173752 1465,170.173752 C1465.60413,170.173752 1466.17588,170.442575 1466.55559,170.905145 L1474.35377,180.405143 L1478.1477,171.227264 C1478.54422,170.268054 1479.62151,169.783179 1480.60701,170.093228 L1480.75404,170.145737 L1480.91651,170.219311 Z"></path>
                        </g>
                      </g>
                    </g>
                  </g>
                </svg>
              )}
            </div>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
            <div className="text-red-600 text-lg mb-2">خطا در بارگذاری</div>
            <p className="text-red-700">{error}</p>
            <button
              onClick={fetchOrders}
              className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              تلاش مجدد
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredStatuses.map((status) => {
              const groups = filteredGroupsBySearch(
                statusGroups[status] || [],
                status
              );
              if (groups.length === 0) return null;

              return (
                <div
                  key={status}
                  className="bg-white rounded-xl shadow-sm border overflow-hidden"
                >
                  <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b">
                    <h2 className="text-xl font-bold text-gray-800 flex items-center gap-3">
                      <span
                        className={`w-3 h-3 rounded-full ${
                          status === "pending"
                            ? "bg-yellow-500"
                            : status === "processing"
                            ? "bg-blue-500"
                            : status === "completed"
                            ? "bg-green-500"
                            : "bg-red-500"
                        }`}
                      ></span>
                      وضعیت: {statusLabels[status]}
                      <span className="bg-gray-200 text-gray-700 px-2 py-1 rounded-full text-sm font-normal">
                        {groups.reduce(
                          (total, group) => total + group.orders.length,
                          0
                        )}{" "}
                        سفارش
                      </span>
                    </h2>
                  </div>
                  <div className="divide-y">
                    {groups.map((group, groupIndex) => (
                      <div
                        key={group.customerName + group.customerPhone}
                        className="p-6"
                      >
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">
                              {group.customerName}
                            </h3>
                            <p className="text-gray-600">
                              {group.customerPhone}
                            </p>
                          </div>
                          <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                            {group.orders.length} سفارش
                          </span>
                        </div>

                        <div className="space-y-4">
                          {group.orders.map((order) => (
                            <div
                              key={order.id}
                              className="border border-gray-200 rounded-lg overflow-hidden"
                            >
                              {/* Order header */}
                              <div className="bg-gray-50 px-4 py-3 border-b flex justify-between items-center">
                                <div className="flex items-center gap-4">
                                  <button
                                    onClick={() =>
                                      toggleOrderExpansion(order.id)
                                    }
                                    className="p-1 hover:bg-gray-200 rounded transition-colors"
                                  >
                                    <svg
                                      className={`w-5 h-5 text-gray-600 transition-transform ${
                                        expandedOrders.has(order.id)
                                          ? "rotate-180"
                                          : ""
                                      }`}
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M19 9l-7 7-7-7"
                                      />
                                    </svg>
                                  </button>
                                  {/* VIP svg */}
                                  {order.items?.some(
                                    (item: any) => item.vipDeadline
                                  ) && (
                                    <svg
                                      className="w-6 h-6"
                                      viewBox="0 -6 34 34"
                                      version="1.1"
                                      xmlns="http://www.w3.org/2000/svg"
                                      fill="#000000"
                                    >
                                      <g
                                        id="SVGRepo_bgCarrier"
                                        stroke-width="0"
                                      ></g>
                                      <g
                                        id="SVGRepo_tracerCarrier"
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                      ></g>
                                      <g id="SVGRepo_iconCarrier">
                                        {" "}
                                        <title>crown</title>{" "}
                                        <desc>Created with Sketch.</desc>{" "}
                                        <defs>
                                          {" "}
                                          <linearGradient
                                            x1="50%"
                                            y1="0%"
                                            x2="50%"
                                            y2="100%"
                                            id="linearGradient-1"
                                          >
                                            {" "}
                                            <stop
                                              stop-color="#FFC923"
                                              offset="0%"
                                            >
                                              {" "}
                                            </stop>{" "}
                                            <stop
                                              stop-color="#FFAD41"
                                              offset="100%"
                                            >
                                              {" "}
                                            </stop>{" "}
                                          </linearGradient>{" "}
                                        </defs>{" "}
                                        <g
                                          id="icons"
                                          stroke="none"
                                          stroke-width="1"
                                          fill="none"
                                          fill-rule="evenodd"
                                        >
                                          {" "}
                                          <g
                                            id="ui-gambling-website-lined-icnos-casinoshunter"
                                            transform="translate(-1513.000000, -2041.000000)"
                                            fill="url(#linearGradient-1)"
                                            fill-rule="nonzero"
                                          >
                                            {" "}
                                            <g
                                              id="4"
                                              transform="translate(50.000000, 1871.000000)"
                                            >
                                              {" "}
                                              <path
                                                d="M1480.91651,170.219311 C1481.3389,170.433615 1481.67193,170.790192 1481.85257,171.227002 L1485.64818,180.405177 L1493.44429,170.905749 C1494.13844,170.059929 1495.39769,169.928221 1496.25688,170.61157 C1496.72686,170.98536 1497,171.548271 1497,172.143061 L1497,189.04671 C1497,190.677767 1495.65685,192 1494,192 L1466,192 C1464.34315,192 1463,190.677767 1463,189.04671 L1463,172.142612 C1463,171.055241 1463.89543,170.173752 1465,170.173752 C1465.60413,170.173752 1466.17588,170.442575 1466.55559,170.905145 L1474.35377,180.405143 L1478.1477,171.227264 C1478.54422,170.268054 1479.62151,169.783179 1480.60701,170.093228 L1480.75404,170.145737 L1480.91651,170.219311 Z"
                                                id="crown"
                                              >
                                                {" "}
                                              </path>{" "}
                                            </g>{" "}
                                          </g>{" "}
                                        </g>{" "}
                                      </g>
                                    </svg>
                                  )}
                                  <div>
                                    <span className="font-medium text-gray-700">
                                      شناسه سفارش:
                                    </span>
                                    <span className="font-mono text-gray-900 ml-2">
                                      {order.id}
                                    </span>
                                  </div>
                                  <div className="text-sm text-gray-500">
                                    {new Date(
                                      order.createdAt
                                    ).toLocaleDateString("fa-IR")}
                                  </div>
                                </div>

                                <div className="flex items-center gap-3">
                                  <label
                                    htmlFor={`status-${order.id}`}
                                    className="text-sm font-medium text-gray-700"
                                  >
                                    وضعیت سفارش:
                                  </label>
                                  <select
                                    id={`status-${order.id}`}
                                    value={order.status}
                                    onChange={(e) =>
                                      handleStatusChange(
                                        order.id,
                                        e.target.value
                                      )
                                    }
                                    disabled={updatingOrderId === order.id}
                                    className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                  >
                                    {statusOptions.map((s) => (
                                      <option key={s} value={s}>
                                        {statusLabels[s]}
                                      </option>
                                    ))}
                                  </select>
                                  {updatingOrderId === order.id && (
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                                  )}
                                </div>
                              </div>

                              {/* Order body */}
                              <div className="p-4 bg-white">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 text-sm">
                                  <div>
                                    <span className="font-medium text-gray-700">
                                      آدرس:
                                    </span>
                                    <p className="text-gray-900 mt-1">
                                      {order.address}
                                    </p>
                                  </div>
                                  {order.coupon && (
                                    <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                                      <span className="font-medium text-green-700">
                                        کوپن اعمال شده:
                                      </span>
                                      <div className="text-green-800 mt-1">
                                        {order.coupon.code} (
                                        {order.coupon.discountPercentage}%)
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {expandedOrders.has(order.id) && (
                                  <div className="overflow-hidden transition-all duration-300">
                                    <div className="overflow-x-auto">
                                      <table className="w-full border-collapse">
                                        <thead>
                                          <tr className="bg-gray-50 border-b border-gray-200">
                                            <th className="text-right py-3 px-4 font-semibold text-gray-700">
                                              محصول
                                            </th>
                                            <th className="text-right py-3 px-4 font-semibold text-gray-700">
                                              ویژگی‌ها
                                            </th>
                                            <th className="text-center py-3 px-4 font-semibold text-gray-700">
                                              تعداد
                                            </th>
                                            <th className="text-center py-3 px-4 font-semibold text-gray-700">
                                              قیمت اصلی
                                            </th>
                                            <th className="text-center py-3 px-4 font-semibold text-gray-700">
                                              قیمت نهایی
                                            </th>
                                            <th className="text-center py-3 px-4 font-semibold text-gray-700">
                                              وضعیت ادمین
                                            </th>
                                            <th className="text-center py-3 px-4 font-semibold text-gray-700">
                                              تخفیف/کوپن
                                            </th>
                                            <th className="text-center py-3 px-4 font-semibold text-gray-700">
                                              مهلت VIP
                                            </th>
                                            <th className="text-center py-3 px-4 font-semibold text-gray-700">
                                              عملیات
                                            </th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-200">
                                          {(order.items || []).map((item) => {
                                            const vipDeadline = item.vipDeadline
                                              ? new Date(item.vipDeadline)
                                              : null;
                                            let vipText = "-";
                                            let vipClass = "text-gray-500";
                                            if (vipDeadline) {
                                              const diff =
                                                vipDeadline.getTime() -
                                                Date.now();
                                              if (diff > 0) {
                                                const days = Math.floor(
                                                  diff / (1000 * 60 * 60 * 24)
                                                );
                                                const hours = Math.floor(
                                                  (diff %
                                                    (1000 * 60 * 60 * 24)) /
                                                    (1000 * 60 * 60)
                                                );
                                                const minutes = Math.floor(
                                                  (diff % (1000 * 60 * 60)) /
                                                    (1000 * 60)
                                                );

                                                vipText = `${
                                                  days > 0
                                                    ? days + " روز و "
                                                    : ""
                                                }${hours} ساعت و ${minutes} دقیقه مانده`;
                                                vipClass =
                                                  "text-green-700 font-medium";
                                              } else {
                                                vipText = "⌛ مهلت گذشته";
                                                vipClass =
                                                  "text-red-600 font-medium";
                                              }
                                            }

                                            return (
                                              <tr
                                                key={item.id}
                                                className="hover:bg-gray-50 transition-colors"
                                              >
                                                <td className="py-3 px-4 text-gray-900 font-medium">
                                                  {item.variant?.product?.title}
                                                </td>
                                                <td className="py-3 px-4 text-gray-700 text-sm">
                                                  {item.variant.attributeValues
                                                    .map(
                                                      (av) =>
                                                        `${av.attribute.name}: ${av.value}`
                                                    )
                                                    .join(", ")}
                                                </td>
                                                <td className="py-3 px-4 text-center">
                                                  <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded-full text-sm font-medium">
                                                    {item.quantity}
                                                  </span>
                                                </td>
                                                <td className="py-3 px-4 text-gray-700 text-center text-sm">
                                                  {(
                                                    item.originalPrice / 10
                                                  ).toLocaleString()}
                                                  تومان
                                                </td>
                                                <td className="py-3 px-4 text-green-700 text-center text-sm">
                                                  {(
                                                    item.finalPrice / 10
                                                  ).toLocaleString()}
                                                  تومان
                                                </td>

                                                <td className="py-3 px-4 text-center">
                                                  <span
                                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                                                      item.adminStatus
                                                        ? ADMIN_STATUS_COLORS[
                                                            item.adminStatus
                                                          ]
                                                        : "text-gray-500 bg-gray-100 border-gray-300"
                                                    }`}
                                                  >
                                                    {item.adminStatus
                                                      ? ADMIN_STATUS_LABELS[
                                                          item.adminStatus
                                                        ]
                                                      : "—"}
                                                  </span>
                                                </td>
                                                <td className="py-3 px-4 text-center text-sm">
                                                  {item.appliedDiscount ? (
                                                    <span className="text-orange-700 bg-orange-100 px-2 py-1 rounded-full">
                                                      {
                                                        item.appliedDiscount
                                                          .percentage
                                                      }
                                                      %
                                                    </span>
                                                  ) : item.appliedCoupon ? (
                                                    <span className="text-purple-700 bg-purple-100 px-2 py-1 rounded-full">
                                                      {item.appliedCoupon.code}
                                                    </span>
                                                  ) : (
                                                    <span className="text-gray-500">
                                                      -
                                                    </span>
                                                  )}
                                                </td>
                                                <td
                                                  className={`py-3 px-4 text-center text-sm ${vipClass}`}
                                                >
                                                  {vipText}
                                                </td>
                                                <td className="py-3 px-4 text-center">
                                                  <button
                                                    onClick={() =>
                                                      handleOpenOrderItem(
                                                        order.id,
                                                        item.id
                                                      )
                                                    }
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                                                  >
                                                    مدیریت
                                                  </button>
                                                </td>
                                              </tr>
                                            );
                                          })}
                                        </tbody>
                                      </table>
                                    </div>

                                    {/* Order summary */}
                                    <div className="flex justify-start items-center bg-gray-100 rounded-2xl p-4 gap-6 mt-4 pt-4 border-t border-gray-200">
                                      <div className="text-right space-y-1">
                                        <div className="flex gap-2 text-gray-700">
                                          <span>مجموع:</span>
                                          <span className="font-mono">
                                            {order.subtotal.toLocaleString()}{" "}
                                            تومان
                                          </span>
                                        </div>
                                        <div className="flex gap-2 text-red-600">
                                          <span>تخفیف‌ها:</span>
                                          <span className="font-mono">
                                            -
                                            {order.discountTotal.toLocaleString()}{" "}
                                            تومان
                                          </span>
                                        </div>
                                        <div className="flex gap-2 text-green-700 font-bold text-lg">
                                          <span>قیمت نهایی:</span>
                                          <span className="font-mono">
                                            {order.totalPrice.toLocaleString()}{" "}
                                            تومان
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {filteredStatuses.every(
          (status) => !statusGroups[status] || statusGroups[status].length === 0
        ) &&
          !loading && (
            <div className="text-center py-12 bg-white rounded-xl shadow-sm border">
              <div className="text-gray-400 text-6xl mb-4">📦</div>
              <h3 className="text-lg font-medium text-gray-500">
                سفارشی یافت نشد
              </h3>
              <p className="text-gray-400 mt-2">
                هیچ سفارشی با وضعیت انتخاب شده وجود ندارد
              </p>
            </div>
          )}

        {/* Order Item Modal */}
        {selectedOrderItem && (
          <OrderItemsModal
            orderId={selectedOrderItem.orderId}
            itemId={selectedOrderItem.itemId}
            onClose={handleCloseModal}
          />
        )}
      </div>
    </AdminLayout>
  );
}
