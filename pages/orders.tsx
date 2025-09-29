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

const statusOptions = ["pending", "processing", "completed", "cancelled", "not_payed"];
const statusLabels: Record<string, string> = {
  pending: "در انتظار",
  processing: "در حال پردازش",
  completed: "تکمیل شده",
  cancelled: "لغو شده",
  not_payed: "پرداخت نشده",
  all: "همه",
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
  const [selectedOrderItem, setSelectedOrderItem] = useState<{orderId: string, itemId: string} | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set());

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

      setStatusGroups(newStatusGroups);
      setError(null);
    } catch (err: any) {
      setError(err.message);
      setStatusGroups({});
    } finally {
      setLoading(false);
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

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">مدیریت سفارشات</h1>
        </div>

        {/* Status Filter Buttons */}
        <div className="flex flex-wrap gap-3 mb-8 p-4">
          {["all", ...statusOptions].map((status) => (
            <button
              key={status}
              onClick={() => setSelectedStatus(status)}
              className={`px-5 py-2.5 rounded-lg font-medium border-2 transition-all duration-200 ${
                selectedStatus === status
                  ? "bg-blue-600 text-white border-blue-600 shadow-md"
                  : "bg-white text-gray-700 border-gray-200 hover:border-blue-400 hover:text-blue-700"
              }`}
            >
              {statusLabels[status]}
            </button>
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
              const groups = statusGroups[status] || [];
              if (groups.length === 0) return null;

              return (
                <div key={status} className="bg-white rounded-xl shadow-sm border overflow-hidden">
                  <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b">
                    <h2 className="text-xl font-bold text-gray-800 flex items-center gap-3">
                      <span className={`w-3 h-3 rounded-full ${
                        status === 'pending' ? 'bg-yellow-500' :
                        status === 'processing' ? 'bg-blue-500' :
                        status === 'completed' ? 'bg-green-500' : 'bg-red-500'
                      }`}></span>
                      وضعیت: {statusLabels[status]}
                      <span className="bg-gray-200 text-gray-700 px-2 py-1 rounded-full text-sm font-normal">
                        {groups.reduce((total, group) => total + group.orders.length, 0)} سفارش
                      </span>
                    </h2>
                  </div>

                  <div className="divide-y">
                    {groups.map((group, groupIndex) => (
                      <div key={group.customerName + group.customerPhone} className="p-6">
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">
                              {group.customerName}
                            </h3>
                            <p className="text-gray-600">{group.customerPhone}</p>
                          </div>
                          <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                            {group.orders.length} سفارش
                          </span>
                        </div>

                        <div className="space-y-4">
                          {group.orders.map((order) => (
                            <div key={order.id} className="border border-gray-200 rounded-lg overflow-hidden">
                              <div className="bg-gray-50 px-4 py-3 border-b flex justify-between items-center">
                                <div className="flex items-center gap-4">
                                  <button
                                    onClick={() => toggleOrderExpansion(order.id)}
                                    className="p-1 hover:bg-gray-200 rounded transition-colors"
                                  >
                                    <svg 
                                      className={`w-5 h-5 text-gray-600 transition-transform ${
                                        expandedOrders.has(order.id) ? 'rotate-180' : ''
                                      }`}
                                      fill="none" 
                                      stroke="currentColor" 
                                      viewBox="0 0 24 24"
                                    >
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                  </button>
                                  <div>
                                    <span className="font-medium text-gray-700">شناسه سفارش:</span>
                                    <span className="font-mono text-gray-900 ml-2">{order.id}</span>
                                  </div>
                                  <div className="text-sm text-gray-500">
                                    {new Date(order.createdAt).toLocaleDateString('fa-IR')}
                                  </div>
                                </div>
                                
                                <div className="flex items-center gap-3">
                                  <label htmlFor={`status-${order.id}`} className="text-sm font-medium text-gray-700">
                                    وضعیت سفارش:
                                  </label>
                                  <select
                                    id={`status-${order.id}`}
                                    value={order.status}
                                    onChange={(e) => handleStatusChange(order.id, e.target.value)}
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

                              <div className="p-4 bg-white">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 text-sm">
                                  <div>
                                    <span className="font-medium text-gray-700">آدرس:</span>
                                    <p className="text-gray-900 mt-1">{order.address}</p>
                                  </div>
                                  {order.coupon && (
                                    <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                                      <span className="font-medium text-green-700">کوپن اعمال شده:</span>
                                      <div className="text-green-800 mt-1">
                                        {order.coupon.code} ({order.coupon.discountPercentage}%)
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
                                            <th className="text-right py-3 px-4 font-semibold text-gray-700">محصول</th>
                                            <th className="text-right py-3 px-4 font-semibold text-gray-700">ویژگی‌ها</th>
                                            <th className="text-center py-3 px-4 font-semibold text-gray-700">تعداد</th>
                                            <th className="text-center py-3 px-4 font-semibold text-gray-700">قیمت اصلی</th>
                                            <th className="text-center py-3 px-4 font-semibold text-gray-700">قیمت نهایی</th>
                                            <th className="text-center py-3 px-4 font-semibold text-gray-700">وضعیت ادمین</th>
                                            <th className="text-center py-3 px-4 font-semibold text-gray-700">تخفیف/کوپن</th>
                                            <th className="text-center py-3 px-4 font-semibold text-gray-700">عملیات</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-200">
                                          {(order.items || []).map((item) => (
                                            <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                                              <td className="py-3 px-4 text-gray-900 font-medium">
                                                {item.variant?.product?.title}
                                              </td>
                                              <td className="py-3 px-4 text-gray-700 text-sm">
                                                {item.variant.attributeValues
                                                  .map((av) => `${av.attribute.name}: ${av.value}`)
                                                  .join(", ")}
                                              </td>
                                              <td className="py-3 px-4 text-center">
                                                <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded-full text-sm font-medium">
                                                  {item.quantity}
                                                </span>
                                              </td>
                                              <td className="py-3 px-4 text-gray-700 text-center text-sm">
                                                {item.originalPrice.toLocaleString()} تومان
                                              </td>
                                              <td className="py-3 px-4 text-green-700 text-center text-sm">
                                                {item.finalPrice.toLocaleString()} تومان
                                              </td>
                                              <td className="py-3 px-4 text-center">
                                                <span
                                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                                                    item.adminStatus
                                                      ? ADMIN_STATUS_COLORS[item.adminStatus]
                                                      : "text-gray-500 bg-gray-100 border-gray-300"
                                                  }`}
                                                >
                                                  {item.adminStatus
                                                    ? ADMIN_STATUS_LABELS[item.adminStatus]
                                                    : "—"}
                                                </span>
                                              </td>
                                              <td className="py-3 px-4 text-center text-sm">
                                                {item.appliedDiscount ? (
                                                  <span className="text-orange-700 bg-orange-100 px-2 py-1 rounded-full">
                                                    {item.appliedDiscount.percentage}%
                                                  </span>
                                                ) : item.appliedCoupon ? (
                                                  <span className="text-purple-700 bg-purple-100 px-2 py-1 rounded-full">
                                                    {item.appliedCoupon.code}
                                                  </span>
                                                ) : (
                                                  <span className="text-gray-500">-</span>
                                                )}
                                              </td>
                                              <td className="py-3 px-4 text-center">
                                                <button
                                                  onClick={() => handleOpenOrderItem(order.id, item.id)}
                                                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                                                >
                                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                  </svg>
                                                  مدیریت
                                                </button>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>

                                    <div className="flex justify-start items-center bg-gray-100 rounded-2xl p-4 gap-6 mt-4 pt-4 border-t border-gray-200">
                                      <div className="text-right space-y-1">
                                        <div className="flex gap-2 text-gray-700">
                                          <span>مجموع:</span>
                                          <span className="font-mono">{order.subtotal.toLocaleString()} تومان</span>
                                        </div>
                                        <div className="flex gap-2 text-red-600">
                                          <span>تخفیف‌ها:</span>
                                          <span className="font-mono">-{order.discountTotal.toLocaleString()} تومان</span>
                                        </div>
                                        <div className="flex gap-2 text-green-700 font-bold text-lg">
                                          <span>قیمت نهایی:</span>
                                          <span className="font-mono">{order.totalPrice.toLocaleString()} تومان</span>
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

        {filteredStatuses.every(status => !statusGroups[status] || statusGroups[status].length === 0) && !loading && (
          <div className="text-center py-12 bg-white rounded-xl shadow-sm border">
            <div className="text-gray-400 text-6xl mb-4">📦</div>
            <h3 className="text-lg font-medium text-gray-500">سفارشی یافت نشد</h3>
            <p className="text-gray-400 mt-2">هیچ سفارشی با وضعیت انتخاب شده وجود ندارد</p>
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