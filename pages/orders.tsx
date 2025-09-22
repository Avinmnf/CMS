import { useEffect, useState } from "react";
import AdminLayout from "@/layout/AdminLayout";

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

const statusOptions = ["pending", "processing", "completed", "cancelled"];
const statusLabels: Record<string, string> = {
  pending: "در انتظار",
  processing: "در حال پردازش",
  completed: "تکمیل شده",
  cancelled: "لغو شده",
  all: "همه",
};

export default function AdminOrdersPage() {
  const ADMIN_STATUS_LABELS: Record<string, string> = {
    pending: "در انتظار",
    processing: "در حال پردازش",
    completed: "تکمیل شده",
    cancelled: "لغو شده",
    out_of_time: "مهلت گذشته",
  };
  const ADMIN_STATUS_COLORS: Record<string, string> = {
    pending: "text-yellow-700 bg-yellow-100",
    processing: "text-blue-700 bg-blue-100",
    completed: "text-green-700 bg-green-100",
    cancelled: "text-red-700 bg-red-100",
    out_of_time: "text-red-900 bg-red-100",
  };

  const [statusGroups, setStatusGroups] = useState<
    Record<string, GroupedOrders[]>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  async function fetchOrders() {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/useorders`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "خطا در دریافت سفارشات");

      // Make sure we have an array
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
        // default items to empty array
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

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredStatuses =
    selectedStatus === "all" ? statusOptions : [selectedStatus];

  return (
    <AdminLayout>
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">مدیریت سفارشات</h1>

        {/* Status Filter Buttons */}
        <div className="flex gap-4 mb-6">
          {["all", ...statusOptions].map((status) => (
            <button
              key={status}
              onClick={() => setSelectedStatus(status)}
              className={`px-4 py-2 rounded font-medium border ${
                selectedStatus === status
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
              }`}
            >
              {statusLabels[status]}
            </button>
          ))}
        </div>

        {loading ? (
          <p>در حال بارگیری...</p>
        ) : error ? (
          <p className="text-red-600">{error}</p>
        ) : (
          filteredStatuses.map((status) => {
            const groups = statusGroups[status] || [];
            if (groups.length === 0) return null;

            return (
              <div key={status} className="mb-10">
                <h2 className="text-xl font-bold mb-4">
                  وضعیت: {statusLabels[status]}
                </h2>

                {groups.map((group) => (
                  <div
                    key={group.customerName + group.customerPhone}
                    className="mb-8 border rounded p-4 shadow-sm"
                  >
                    <h3 className="text-lg font-semibold mb-2">
                      {group.customerName} - {group.customerPhone}
                    </h3>

                    {group.orders.map((order) => (
                      <div
                        key={order.id}
                        className="mb-4 p-3 border rounded bg-gray-50"
                      >
                        <div className="flex justify-between items-center mb-2">
                          <div>
                            <strong>شناسه سفارش:</strong> {order.id}
                          </div>
                          <div>
                            <label
                              htmlFor={`status-${order.id}`}
                              className="mr-2 font-semibold"
                            >
                              وضعیت:
                            </label>
                            <select
                              id={`status-${order.id}`}
                              value={order.status}
                              onChange={(e) =>
                                handleStatusChange(order.id, e.target.value)
                              }
                              disabled={updatingOrderId === order.id}
                              className="border rounded px-2 py-1"
                            >
                              {statusOptions.map((s) => (
                                <option key={s} value={s}>
                                  {statusLabels[s]}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="mb-2">
                          <strong>آدرس:</strong> {order.address}
                        </div>

                        {order.coupon && (
                          <div className="mb-2 text-green-700">
                            <strong>کوپن اعمال شده:</strong> {order.coupon.code}{" "}
                            ({order.coupon.discountPercentage}%)
                          </div>
                        )}

                        <table className="w-full border-collapse border border-gray-300 mb-2">
                          <thead>
                            <tr className="bg-gray-100">
                              <th className="border px-4 py-2">محصول</th>
                              <th className="border px-4 py-2">ویژگی‌ها</th>
                              <th className="border px-4 py-2">تعداد</th>
                              <th className="border px-4 py-2">قیمت اصلی</th>
                              <th className="border px-4 py-2">قیمت نهایی</th>
                              <th className="border px-4 py-2">وضعیت ادمین</th>
                              <th className="border px-4 py-2">تخفیف/کوپن</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(order.items || []).map((item) => (
                              <tr key={item.id} className="text-sm">
                                <td className="border px-4 py-2">
                                  {item.variant?.product?.title}
                                </td>
                                <td className="border px-4 py-2">
                                  {item.variant.attributeValues
                                    .map(
                                      (av) =>
                                        `${av.attribute.name}: ${av.value}`
                                    )
                                    .join(", ")}
                                </td>
                                <td className="border px-4 py-2">
                                  {item.quantity}
                                </td>
                                <td className="border px-4 py-2">
                                  {item.originalPrice.toLocaleString()}
                                </td>
                                <td className="border px-4 py-2">
                                  {item.finalPrice.toLocaleString()}
                                </td>

                                <td className="border px-4 py-2">
                                  <span
                                    className={`px-2 py-1 rounded-full font-semibold ${
                                      item.adminStatus
                                        ? ADMIN_STATUS_COLORS[item.adminStatus]
                                        : "text-gray-500"
                                    }`}
                                  >
                                    {item.adminStatus
                                      ? ADMIN_STATUS_LABELS[item.adminStatus]
                                      : "—"}
                                  </span>
                                </td>

                                <td className="border px-4 py-2">
                                  {item.appliedDiscount
                                    ? `${item.appliedDiscount.percentage}%`
                                    : item.appliedCoupon
                                    ? `کوپن: ${item.appliedCoupon.code}`
                                    : "-"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        <div className="text-right font-semibold mt-2">
                          <div>مجموع: {order.subtotal.toLocaleString()}</div>
                          <div>
                            تخفیف‌ها: {order.discountTotal.toLocaleString()}
                          </div>
                          <div>
                            قیمت نهایی: {order.totalPrice.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            );
          })
        )}
      </div>
    </AdminLayout>
  );
}
