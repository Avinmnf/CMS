// pages/admin/orders.tsx
import { useState } from 'react';
import AdminLayout from '@/layout/AdminLayout';
import { useOrders, GroupedOrders, Order } from './api/orders/useOrders';

const statusOptions = ['pending', 'processing', 'completed', 'cancelled'];
const statusLabels: Record<string, string> = {
  pending: 'در انتظار',
  processing: 'در حال پردازش',
  completed: 'تکمیل شده',
  cancelled: 'لغو شده',
  all: 'همه',
};

export default function AdminOrdersPage() {
  const [selectedStatus, setSelectedStatus] = useState('all');
  const { statusGroups, loading, error, updatingOrderId, updateOrderStatus } = useOrders();

  const filteredStatuses = selectedStatus === 'all' ? statusOptions : [selectedStatus];

  return (
    <AdminLayout>
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">مدیریت سفارشات</h1>

        {/* Status Filter Buttons */}
        <div className="flex gap-4 mb-6">
          {['all', ...statusOptions].map((status) => (
            <button
              key={status}
              onClick={() => setSelectedStatus(status)}
              className={`px-4 py-2 rounded font-medium border ${
                selectedStatus === status
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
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
            const groups: GroupedOrders[] = statusGroups[status] || [];
            if (groups.length === 0) return null;

            return (
              <div key={status} className="mb-10">
                <h2 className="text-xl font-bold mb-4">وضعیت: {statusLabels[status]}</h2>

                {groups.map((group) => (
                  <div
                    key={group.customerName + group.customerPhone}
                    className="mb-8 border rounded p-4 shadow-sm"
                  >
                    <h3 className="text-lg font-semibold mb-2">
                      {group.customerName} - {group.customerPhone}
                    </h3>

                    {group.orders.map((order: Order) => (
                      <div
                        key={order.id}
                        className="mb-4 p-3 border rounded bg-gray-50"
                      >
                        {/* Order Header */}
                        <div className="flex justify-between items-center mb-2">
                          <div>
                            <strong>شناسه سفارش:</strong> {order.id}
                          </div>
                          <div>
                            <label htmlFor={`status-${order.id}`} className="mr-2 font-semibold">
                              وضعیت:
                            </label>
                            <select
                              id={`status-${order.id}`}
                              value={order.status}
                              onChange={(e) => updateOrderStatus(order.id, e.target.value)}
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

                        {/* Address */}
                        <div className="mb-2">
                          <strong>آدرس:</strong> {order.address}
                        </div>

                        {/* Coupon */}
                        {order.coupon && (
                          <div className="mb-2 text-green-700">
                            <strong>کوپن اعمال شده:</strong> {order.coupon.code} ({order.coupon.discountPercentage}%)
                          </div>
                        )}

                        {/* Items Table */}
                        <table className="w-full border-collapse border border-gray-300 mb-2">
                          <thead>
                            <tr className="bg-gray-100">
                              <th className="border px-4 py-2">محصول</th>
                              <th className="border px-4 py-2">ویژگی‌ها</th>
                              <th className="border px-4 py-2">تعداد</th>
                              <th className="border px-4 py-2">قیمت اصلی</th>
                              <th className="border px-4 py-2">قیمت نهایی</th>
                              <th className="border px-4 py-2">تخفیف/کوپن</th>
                            </tr>
                          </thead>
                          <tbody>
                            {order.items.map((item) => (
                              <tr key={item.id} className="text-sm">
                                <td className="border px-4 py-2">{item.variant.product.title}</td>
                                <td className="border px-4 py-2">
                                  {item.variant.attributeValues
                                    .map((av) => `${av.attribute.name}: ${av.value}`)
                                    .join(', ')}
                                </td>
                                <td className="border px-4 py-2">{item.quantity}</td>
                                <td className="border px-4 py-2">{item.originalPrice.toLocaleString()}</td>
                                <td className="border px-4 py-2">{item.finalPrice.toLocaleString()}</td>
                                <td className="border px-4 py-2">
                                  {item.appliedDiscount
                                    ? `${item.appliedDiscount.percentage}%`
                                    : item.appliedCoupon
                                    ? `کوپن: ${item.appliedCoupon.code}`
                                    : '-'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        {/* Totals */}
                        <div className="text-right font-semibold mt-2">
                          <div>مجموع: {order.subtotal.toLocaleString()}</div>
                          <div>تخفیف‌ها: {order.discountTotal.toLocaleString()}</div>
                          <div>قیمت نهایی: {order.totalPrice.toLocaleString()}</div>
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
