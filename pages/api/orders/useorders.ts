// hooks/useOrders.ts
import { useState, useEffect } from 'react';

export type OrderItem = {
  id: string;
  quantity: number;
  originalPrice: number;
  finalPrice: number;
  appliedDiscount?: { id: string; percentage: number } | null;
  appliedCoupon?: { id: string; code: string; discountPercentage: number } | null;
  variant: {
    product: { title: string };
    attributeValues: { value: string; attribute: { name: string } }[];
  };
};

export type Order = {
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

export type GroupedOrders = {
  customerName: string;
  customerPhone: string;
  orders: Order[];
  allItems: OrderItem[];
};

export function useOrders() {
  const [statusGroups, setStatusGroups] = useState<Record<string, GroupedOrders[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  async function fetchOrders() {
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_SERVER_URL}/getorders`); // updated route
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'خطا در دریافت سفارشات');

      const orders: Order[] = json.orders;

      const statusOptions = ['pending', 'processing', 'completed', 'cancelled'];
      const statusMap: Record<string, Map<string, GroupedOrders>> = {
        pending: new Map(),
        processing: new Map(),
        completed: new Map(),
        cancelled: new Map(),
      };

      orders.forEach((order) => {
        const key = order.customerName + '|' + order.customerPhone;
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
        group.allItems.push(...order.items);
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

  async function updateOrderStatus(orderId: string, newStatus: string) {
    setUpdatingOrderId(orderId);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, status: newStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'خطا در بروزرسانی سفارش');

      await fetchOrders(); // refresh after update
    } catch (err: any) {
      alert('خطا در بروزرسانی وضعیت سفارش: ' + err.message);
    } finally {
      setUpdatingOrderId(null);
    }
  }

  useEffect(() => {
    fetchOrders();
  }, []);

  return {
    statusGroups,
    loading,
    error,
    updatingOrderId,
    fetchOrders,
    updateOrderStatus,
  };
}
