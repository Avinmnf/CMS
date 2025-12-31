import { useEffect, useState } from "react";
import AdminLayout from "@/layout/AdminLayout";
import OrderItemsModal from "@/components/orders/OrderItemModal";
import {
  FaSearch,
  FaTrash,
  FaEye,
  FaEdit,
  FaFilter,
  FaCrown,
  FaTag,
  FaShoppingCart,
  FaUser,
  FaPhone,
  FaMapMarkerAlt,
  FaCalendar,
  FaMoneyBillWave,
  FaPercent,
  FaClock,
  FaExclamationTriangle,
} from "react-icons/fa";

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

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  processing: "bg-blue-100 text-blue-800 border-blue-200",
  completed: "bg-green-100 text-green-800 border-green-200",
  cancelled: "bg-red-100 text-red-800 border-red-200",
  not_payed: "bg-gray-100 text-gray-800 border-gray-200",
  vip: "bg-purple-100 text-purple-800 border-purple-200",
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

  const [statusGroups, setStatusGroups] = useState<Record<string, GroupedOrders[]>>({});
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
      fetchOrders();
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

  const getVipTimeRemaining = (vipDeadline: string) => {
    const deadline = new Date(vipDeadline);
    const diff = deadline.getTime() - Date.now();

    if (diff > 0) {
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      return {
        text: `${days > 0 ? days + " روز و " : ""}${hours} ساعت و ${minutes} دقیقه مانده`,
        class: "text-green-600 bg-green-50 border-green-200",
        icon: <FaClock className="text-green-500" />
      };
    } else {
      return {
        text: "مهلت گذشته",
        class: "text-red-600 bg-red-50 border-red-200",
        icon: <FaExclamationTriangle className="text-red-500" />
      };
    }
  };

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-50/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header Section */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  مدیریت سفارشات
                </h1>
                <p className="mt-2 text-sm text-gray-600">
                  نظارت و مدیریت کامل سفارشات مشتریان
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleBulkDeleteOrderItems}
                  className="flex items-center justify-center gap-2 bg-red-500 text-white px-4 py-2.5 rounded-xl hover:bg-red-600 transition-all duration-200 font-medium"
                >
                  <FaTrash className="text-sm" />
                  حذف همه آیتم‌ها
                </button>

                <button
                  onClick={deleteAllOrders}
                  className="flex items-center justify-center gap-2 bg-red-600 text-white px-4 py-2.5 rounded-xl hover:bg-red-700 transition-all duration-200 font-medium"
                >
                  <FaTrash className="text-sm" />
                  حذف همه سفارش‌ها
                </button>
              </div>
            </div>
          </div>

          {/* Search and Filter Section */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1 relative">
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                  <FaSearch />
                </div>
                <input
                  type="text"
                  placeholder="جستجو بر اساس شناسه، نام مشتری، شماره یا محصول..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pr-10 pl-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                />
              </div>
            </div>

            {/* Status Filter Buttons */}
            <div className="flex flex-wrap gap-3 mt-4">
              {["all", ...statusOptions].map((status) => (
                <div key={status} className="relative">
                  <button
                    onClick={() => setSelectedStatus(status)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium border-2 transition-all duration-200 ${selectedStatus === status
                        ? "bg-blue-600 text-white border-blue-600 shadow-md"
                        : "bg-white text-gray-700 border-gray-200 hover:border-blue-400 hover:text-blue-700"
                      }`}
                  >
                    {status === "vip" && <FaCrown className="text-yellow-500" />}
                    {statusLabels[status]}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-20">
              <div className="flex flex-col items-center justify-center gap-3">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                <span className="text-gray-500">در حال بارگذاری سفارشات...</span>
              </div>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
              <div className="text-red-600 text-lg mb-3">خطا در بارگذاری</div>
              <p className="text-red-700 mb-4">{error}</p>
              <button
                onClick={fetchOrders}
                className="px-6 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-medium"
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
                    className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
                  >
                    {/* Status Header */}
                    <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b border-gray-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full ${status === "pending" ? "bg-yellow-500" :
                              status === "processing" ? "bg-blue-500" :
                                status === "completed" ? "bg-green-500" :
                                  status === "vip" ? "bg-purple-500" : "bg-red-500"
                            }`}></div>
                          <h2 className="text-xl font-bold text-gray-800">
                            {statusLabels[status]}
                          </h2>
                          <span className="bg-gray-200 text-gray-700 px-3 py-1 rounded-full text-sm font-medium">
                            {groups.reduce((total, group) => total + group.orders.length, 0)} سفارش
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Orders List */}
                    <div className="divide-y divide-gray-100">
                      {groups.map((group, groupIndex) => (
                        <div
                          key={group.customerName + group.customerPhone}
                          className="p-6 hover:bg-gray-50/50 transition-colors duration-150"
                        >
                          {/* Customer Header */}
                          <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-4">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                                  <FaUser className="text-white text-lg" />
                                </div>
                                <div>
                                  <h3 className="text-lg font-semibold text-gray-900">
                                    {group.customerName}
                                  </h3>
                                  <div className="flex items-center gap-2 text-gray-600 mt-1">
                                    <FaPhone className="text-sm" />
                                    <span>{group.customerPhone}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                            <span className="bg-blue-100 text-blue-800 px-3 py-1.5 rounded-full text-sm font-medium">
                              {group.orders.length} سفارش
                            </span>
                          </div>

                          {/* Orders */}
                          <div className="space-y-4">
                            {group.orders.map((order) => (
                              <div
                                key={order.id}
                                className="border border-gray-200 rounded-xl overflow-hidden bg-white hover:shadow-sm transition-shadow duration-200"
                              >
                                {/* Order Header */}
                                <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                      <button
                                        onClick={() => toggleOrderExpansion(order.id)}
                                        className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
                                      >
                                        <svg
                                          className={`w-5 h-5 text-gray-600 transition-transform ${expandedOrders.has(order.id)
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

                                      {order.items?.some((item: any) => item.vipDeadline) && (
                                        <div className="flex items-center gap-2 bg-gradient-to-r from-yellow-100 to-orange-100 px-3 py-1.5 rounded-full border border-yellow-200">
                                          <FaCrown className="text-yellow-600 text-sm" />
                                          <span className="text-yellow-700 text-sm font-medium">VIP</span>
                                        </div>
                                      )}

                                      <div className="flex items-center gap-6">
                                        <div>
                                          <span className="text-sm font-medium text-gray-700">شناسه:</span>
                                          <span className="font-mono text-gray-900 text-sm mr-2 bg-gray-100 px-2 py-1 rounded">
                                            {order.id}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-gray-500 text-sm">
                                          <FaCalendar className="text-sm" />
                                          {new Date(order.createdAt).toLocaleDateString("fa-IR")}
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                      <select
                                        value={order.status}
                                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                                        disabled={updatingOrderId === order.id}
                                        className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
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
                                </div>

                                {/* Order Details */}
                                <div className="p-6">
                                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">


                                    {order.coupon && (
                                      <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                                        <div className="flex items-center gap-2 text-green-700">
                                          <FaPercent className="text-sm" />
                                          <span className="font-medium">کوپن اعمال شده:</span>
                                        </div>
                                        <div className="text-green-800 text-sm mt-1">
                                          {order.coupon.code} ({order.coupon.discountPercentage}%)
                                        </div>
                                      </div>
                                    )}
                                  </div>

                                  {expandedOrders.has(order.id) && (
                                    <div className="overflow-hidden transition-all duration-300">
                                      {/* Items Table */}
                                      <div className="overflow-x-auto rounded-xl border border-gray-200">
                                        <table className="w-full">
                                          <thead className="bg-gray-50 border-b border-gray-200">
                                            <tr>
                                              <th className="text-right py-4 px-4 font-semibold text-gray-700 text-sm">محصول</th>
                                              <th className="text-right py-4 px-4 font-semibold text-gray-700 text-sm">ویژگی‌ها</th>
                                              <th className="text-center py-4 px-4 font-semibold text-gray-700 text-sm">تعداد</th>
                                              <th className="text-center py-4 px-4 font-semibold text-gray-700 text-sm">قیمت اصلی</th>
                                              <th className="text-center py-4 px-4 font-semibold text-gray-700 text-sm">قیمت نهایی</th>
                                              <th className="text-center py-4 px-4 font-semibold text-gray-700 text-sm">وضعیت</th>
                                              <th className="text-center py-4 px-4 font-semibold text-gray-700 text-sm">تخفیف</th>
                                              <th className="text-center py-4 px-4 font-semibold text-gray-700 text-sm">مهلت VIP</th>
                                              <th className="text-center py-4 px-4 font-semibold text-gray-700 text-sm">عملیات</th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-gray-200">
                                            {(order.items || []).map((item) => {
                                              const vipInfo = item.vipDeadline
                                                ? getVipTimeRemaining(item.vipDeadline)
                                                : null;

                                              return (
                                                <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                                                  <td className="py-4 px-4">
                                                    <div className="text-gray-900 font-medium text-sm">
                                                      {item.variant?.product?.title}
                                                    </div>
                                                  </td>
                                                  <td className="py-4 px-4">
                                                    <div className="text-gray-600 text-sm">
                                                      {item.variant.attributeValues
                                                        .map((av) => `${av.attribute.name}: ${av.value}`)
                                                        .join("، ")}
                                                    </div>
                                                  </td>
                                                  <td className="py-4 px-4 text-center">
                                                    <span className="bg-gray-100 text-gray-800 px-2.5 py-1 rounded-full text-sm font-medium">
                                                      {item.quantity}
                                                    </span>
                                                  </td>
                                                  <td className="py-4 px-4 text-center text-gray-600 text-sm">
                                                    {(item.originalPrice / 10).toLocaleString()} تومان
                                                  </td>
                                                  <td className="py-4 px-4 text-center text-green-600 text-sm font-medium">
                                                    {(item.finalPrice / 10).toLocaleString()} تومان
                                                  </td>
                                                  <td className="py-4 px-4 text-center">
                                                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${ADMIN_STATUS_COLORS[item.adminStatus || "pending"]}`}>
                                                      {ADMIN_STATUS_LABELS[item.adminStatus || "pending"]}
                                                    </span>
                                                  </td>
                                                  <td className="py-4 px-4 text-center">
                                                    {item.appliedDiscount ? (
                                                      <span className="inline-flex items-center gap-1 bg-orange-100 text-orange-700 px-2.5 py-1 rounded-full text-xs font-medium">
                                                        <FaPercent className="text-xs" />
                                                        {item.appliedDiscount.percentage}%
                                                      </span>
                                                    ) : item.appliedCoupon ? (
                                                      <span className="inline-flex items-center gap-1 bg-purple-100 text-purple-700 px-2.5 py-1 rounded-full text-xs font-medium">
                                                        <FaTag className="text-xs" />
                                                        {item.appliedCoupon.code}
                                                      </span>
                                                    ) : (
                                                      <span className="text-gray-400 text-sm">-</span>
                                                    )}
                                                  </td>
                                                  <td className="py-4 px-4 text-center">
                                                    {vipInfo ? (
                                                      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${vipInfo.class}`}>
                                                        {vipInfo.icon}
                                                        {vipInfo.text}
                                                      </div>
                                                    ) : (
                                                      <span className="text-gray-400 text-sm">-</span>
                                                    )}
                                                  </td>
                                                  <td className="py-4 px-4 text-center">
                                                    <button
                                                      onClick={() => handleOpenOrderItem(order.id, item.id)}
                                                      className="inline-flex items-center gap-2 bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                                                    >
                                                      <FaEdit className="text-xs" />
                                                      مدیریت
                                                    </button>
                                                  </td>
                                                </tr>
                                              );
                                            })}
                                          </tbody>
                                        </table>
                                      </div>

                                      {/* Order Summary */}
                                      <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-6 mt-4 border border-gray-200">
                                        <div className="flex items-center justify-between">
                                          <div className="space-y-2">
                                            <div className="flex items-center gap-3 text-gray-700">
                                              <FaShoppingCart className="text-gray-400" />
                                              <span>مجموع:</span>
                                              <span className="font-mono text-lg">{order.subtotal.toLocaleString()} تومان</span>
                                            </div>
                                            <div className="flex items-center gap-3 text-red-600">
                                              <FaPercent className="text-red-400" />
                                              <span>تخفیف‌ها:</span>
                                              <span className="font-mono text-lg">-{order.discountTotal.toLocaleString()} تومان</span>
                                            </div>
                                            <div className="flex items-center gap-3 text-green-700 font-bold text-lg">
                                              <FaMoneyBillWave className="text-green-500" />
                                              <span>قیمت نهایی:</span>
                                              <span className="font-mono text-xl">
                                                {(order.totalPrice / 10).toLocaleString()} تومان
                                              </span>
                                            </div>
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

          {/* Empty State */}
          {filteredStatuses.every(
            (status) => !statusGroups[status] || statusGroups[status].length === 0
          ) &&
            !loading && (
              <div className="text-center py-16 bg-white rounded-2xl shadow-sm border border-gray-200">
                <div className="text-gray-300 text-6xl mb-4">📦</div>
                <h3 className="text-lg font-medium text-gray-500 mb-2">
                  سفارشی یافت نشد
                </h3>
                <p className="text-gray-400">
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
      </div>
    </AdminLayout>
  );
}