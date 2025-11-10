"use client";

import { useEffect, useState } from "react";

type PageView = {
  id: string;
  url: string;
  title: string;
  viewedAt: string;
};

type PageViewGrouped = {
  url: string;
  title: string;
  views: number;
  lastViewed: string;
};

export default function PageViewsList() {
  const [pageViews, setPageViews] = useState<PageViewGrouped[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const fetchPageViews = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`api/views/get-pages-views`);
      if (!res.ok)
        throw new Error(`Failed to fetch page views (${res.status})`);
      const data: PageView[] = await res.json();

      // Group by URL
      const grouped: Record<string, PageViewGrouped> = {};
      data.forEach((pv) => {
        if (grouped[pv.url]) {
          grouped[pv.url].views += 1;
          if (new Date(pv.viewedAt) > new Date(grouped[pv.url].lastViewed)) {
            grouped[pv.url].lastViewed = pv.viewedAt;
          }
        } else {
          grouped[pv.url] = {
            url: pv.url,
            title: pv.title,
            views: 1,
            lastViewed: pv.viewedAt,
          };
        }
      });

      setPageViews(Object.values(grouped));
    } catch (err: any) {
      console.error(err);
      setError(err.message || "خطایی رخ داده است");
    } finally {
      setLoading(false);
      setCurrentPage(1);
    }
  };

  useEffect(() => {
    fetchPageViews();
  }, []);

  // Format date to Persian
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString("fa-IR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Get view intensity color
  const getViewIntensity = (views: number) => {
    if (views >= 100) return "text-green-600 bg-green-50";
    if (views >= 50) return "text-blue-600 bg-blue-50";
    if (views >= 20) return "text-amber-600 bg-amber-50";
    return "text-gray-600 bg-gray-50";
  };

  // Pagination logic
  const totalPages = Math.ceil(pageViews.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentViews = pageViews.slice(startIndex, startIndex + itemsPerPage);

  if (loading) {
    return (
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl border border-gray-200/60 shadow-sm p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-bold text-gray-900">
              آمار بازدید صفحات
            </h3>
            <p className="text-gray-500 text-sm mt-1">
              تجزیه و تحلیل بازدید صفحات
            </p>
          </div>
          <div className="w-6 h-6 bg-gray-200 rounded-lg animate-pulse"></div>
        </div>
        <div className="space-y-4">
          {[...Array(5)].map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 p-4 animate-pulse"
            >
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
              <div className="h-8 w-16 bg-gray-200 rounded-xl"></div>
              <div className="h-3 bg-gray-200 rounded w-20"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl border border-gray-200/60 shadow-sm p-8">
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-red-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
          </div>
          <h4 className="text-red-600 font-medium mb-2">
            خطا در بارگذاری داده‌ها
          </h4>
          <p className="text-gray-500 text-sm mb-4">{error}</p>
          <button
            onClick={fetchPageViews}
            className="inline-flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors duration-300"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            تلاش مجدد
          </button>
        </div>
      </div>
    );
  }

  if (pageViews.length === 0) {
    return (
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl border border-gray-200/60 shadow-sm p-8">
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
          <h4 className="text-gray-900 font-medium mb-2">
            هنوز بازیدی ثبت نشده
          </h4>
          <p className="text-gray-500 text-sm">
            با بازدید کاربران از صفحات، آمار اینجا نمایش داده می‌شود
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-3xl border border-gray-200/60 shadow-sm hover:shadow-md transition-all duration-500 p-8">
      {/* Page Views List */}
      <div className="space-y-3">
        {currentViews.map((pv, index) => (
          <div
            key={pv.url}
            className="flex items-center gap-4 p-4 rounded-2xl hover:bg-gray-50/50 transition-all duration-300 group border border-transparent hover:border-gray-200/60"
          >
            {/* Page Icon and Number */}
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center shadow-sm">
                <svg
                  className="w-6 h-6 text-blue-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <div className="absolute -top-1 -right-1 w-5 h-5 bg-gray-600 rounded-full flex items-center justify-center text-xs text-white font-medium shadow-sm">
                {startIndex + index + 1}
              </div>
            </div>

            {/* Page Info */}
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-gray-900 text-sm truncate group-hover:text-blue-600 transition-colors duration-300">
                {pv.title || "صفحه بدون عنوان"}
              </h4>
              <p className="text-xs text-gray-500 truncate mt-1" dir="ltr">
                webofen.com{pv.url}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                آخرین بازدید: {formatDate(pv.lastViewed)}
              </p>
            </div>

            {/* Views Count */}
            <div className="text-left">
              <div
                className={`px-3 py-2 rounded-xl font-semibold text-sm ${getViewIntensity(
                  pv.views
                )}`}
              >
                {pv.views.toLocaleString()} بازدید
              </div>
              <div className="flex items-center gap-1 mt-1 justify-st">
                <div
                  className={`w-2 h-2 rounded-full ${
                    pv.views >= 50
                      ? "bg-green-500"
                      : pv.views >= 20
                      ? "bg-blue-500"
                      : "bg-gray-400"
                  }`}
                ></div>
                <span className="text-xs text-gray-500">
                  {pv.views >= 50
                    ? "پر بازدید"
                    : pv.views >= 20
                    ? "متوسط"
                    : "کم"}
                </span>
              </div>
            </div>

            {/* Hover Action */}
            <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <button
                onClick={() =>
                  window.open(`${process.env.NEXT_PUBLIC_WEBOFEN}/${pv.url}`, "_blank")
                }
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors duration-300"
              >
                <svg
                  className="w-4 h-4 text-gray-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                  />
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center mt-6 gap-2">
          <button
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="p-2 hover:bg-gray-100 rounded-xl transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg
              className="w-5 h-5 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
            <button
              key={num}
              onClick={() => setCurrentPage(num)}
              className={`w-10 h-10 rounded-xl text-sm font-medium transition-all duration-300 ${
                currentPage === num
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-200"
              }`}
            >
              {num}
            </button>
          ))}

          <button
            onClick={() =>
              setCurrentPage((prev) => Math.min(prev + 1, totalPages))
            }
            disabled={currentPage === totalPages}
            className="p-2 hover:bg-gray-100 rounded-xl transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg
              className="w-5 h-5 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Summary */}
      <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200/60">
        <p className="text-sm text-gray-500">
          نمایش {startIndex + 1}-
          {Math.min(startIndex + itemsPerPage, pageViews.length)} از{" "}
          {pageViews.length} صفحه
        </p>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-green-500"></div>
            <span>پر بازدید</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-blue-500"></div>
            <span>متوسط</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-gray-400"></div>
            <span>کم</span>
          </div>
        </div>
      </div>
    </div>
  );
}
