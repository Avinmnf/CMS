"use client";

import { useEffect, useState } from "react";
import ConfirmModal from "@/components/ui/ConfirmModal";

type PageViewData = {
  [url: string]: {
    count: number;
    title: string;
  };
};

export default function PageViewsTable() {
  const [data, setData] = useState<PageViewData>({});
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [urlToDelete, setUrlToDelete] = useState<string | null>(null);

  const itemsPerPage = 10;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const res = await fetch("/api/page-views-report");
    const result = await res.json();
    setData(result);
    setLoading(false);
  };

  const confirmDelete = (url: string) => {
    setUrlToDelete(url);
    setIsModalOpen(true);
  };

  const deleteConfirmedUrl = async () => {
    if (urlToDelete) {
      try {
        const res = await fetch("/api/page-views-report", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: urlToDelete }),
        });

        if (res.ok) {
          // آپدیت state سمت کلاینت
          const newData = { ...data };
          delete newData[urlToDelete];
          setData(newData);
        } else {
          console.error("❌ خطا در حذف از سرور");
        }
      } catch (error) {
        console.error("❌ خطا:", error);
      }
    }

    setIsModalOpen(false);
    setUrlToDelete(null);
  };

  const entries = Object.entries(data);
  const totalPages = Math.ceil(entries.length / itemsPerPage);
  const currentData = entries.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  if (loading) return <p>در حال بارگذاری بازدید صفحات...</p>;

  return (
    <div className="mt-10 bg-white rounded-xl shadow p-6">
      <h3 className="text-lg font-semibold mb-4">آمار بازدید صفحات</h3>
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto text-right">
          <thead>
            <tr className="bg-gray-100">
              <th className="px-4 py-2 text-center">آدرس صفحه</th>
              <th className="px-4 py-2 text-center">عنوان</th>
              <th className="px-4 py-2 text-center">تعداد بازدید</th>
              <th className="px-4 py-2 text-center">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {currentData.map(([url, info]) => (
              <tr key={url} className="border-t">
                <td className="px-4 py-2 break-words text-center">
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    {url}
                  </a>
                </td>
                <td className="px-4 py-2 border-r text-center">
                  {info.title || "-"}
                </td>
                <td className="px-4 py-2 border-r text-center">
                  {info.count || 0}
                </td>
                <td className="px-4 py-2 border-r text-center">
                  <button
                    onClick={() => confirmDelete(url)}
                    className="text-red-600 hover:underline"
                  >
                    حذف
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* pagination */}
      <div className="mt-4 flex justify-center items-center gap-2">
        <button
          disabled={currentPage === 1}
          onClick={() => setCurrentPage((p) => p - 1)}
          className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 disabled:opacity-50"
        >
          قبلی
        </button>
        <span className="px-2">
          صفحه {currentPage} از {totalPages || 1}
        </span>
        <button
          disabled={currentPage === totalPages}
          onClick={() => setCurrentPage((p) => p + 1)}
          className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 disabled:opacity-50"
        >
          بعدی
        </button>
      </div>

      {/* modal delete confirmation */}
      <ConfirmModal
        isOpen={isModalOpen}
        message="آیا مطمئن هستید که می‌خواهید این صفحه را حذف کنید؟"
        onConfirm={deleteConfirmedUrl}
        onCancel={() => {
          setIsModalOpen(false);
          setUrlToDelete(null);
        }}
      />
    </div>
  );
}
