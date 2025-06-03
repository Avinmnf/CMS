'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import AdminLayout from "../../layout/AdminLayout";

// نوع داده فهرست
type Menu = {
  id: string;
  title: string;
};

export default function MenusPage() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const searchParams = useSearchParams();

  const fetchMenus = () => {
    setLoading(true);

    // شبیه‌سازی دریافت داده از API
    const mockMenus = [
      { id: '1', title: 'منوی اصلی' },
      { id: '2', title: 'فوتر سایت' },
      { id: '3', title: 'منوی موبایل' },
    ];

    // تأخیر مصنوعی برای نمایش لودینگ (اختیاری)
    setTimeout(() => {
      setMenus(mockMenus);
      setLoading(false);
    }, 500);
  };

  useEffect(() => {
    fetchMenus();
  }, []);

  // اگر از صفحه new برگشتیم با query ?refresh=true، داده‌ها رو دوباره بگیر
  useEffect(() => {
    if (searchParams.get('refresh') === 'true') {
      fetchMenus();
    }
  }, [searchParams]);

  return (
    <AdminLayout>
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-6">فهرست‌ ها</h1>

        <div className="mb-4">
          <Link
            href="/menu/new"
            className="bg-blue-200 text-white px-4 py-2 rounded hover:bg-blue-300"
          >
            افزودن فهرست جدید
          </Link>
        </div>

        {loading ? (
          <p>در حال بارگذاری...</p>
        ) : menus.length === 0 ? (
          <p>هیچ فهرستی یافت نشد.</p>
        ) : (
          <table className="min-w-full border border-gray-300 text-right bg-white rounded shadow">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2 border-b">عنوان</th>
                <th className="px-4 py-2 border-b">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {menus.map((menu) => (
                <tr key={menu.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-2">{menu.title}</td>
                  <td className="px-4 py-2">
                    <Link
                      href={`/admin/menus/${menu.id}`}
                      className="text-blue-600 hover:underline"
                    >
                      ویرایش
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  );
}
