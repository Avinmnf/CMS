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
      if (!res.ok) throw new Error(`Failed to fetch page views (${res.status})`);
      const data: PageView[] = await res.json();

      // group by URL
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
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
      setCurrentPage(1); // reset to first page on refresh
    }
  };

  useEffect(() => {
    fetchPageViews();
  }, []);

  if (loading)
    return (
      <p className="text-center py-6 text-gray-500 animate-pulse">Loading...</p>
    );
  if (error) return <p className="text-center py-6 text-red-600">{error}</p>;
  if (pageViews.length === 0)
    return (
      <p className="text-center py-6 text-gray-600">
        No page views recorded yet.
      </p>
    );

  // Pagination logic
  const totalPages = Math.ceil(pageViews.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentViews = pageViews.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="overflow-x-auto p-4">
      <h2 className="text-2xl font-bold mb-4">Page Views</h2>
      <table className="min-w-full bg-white border border-gray-300 rounded-lg">
        <thead>
          <tr className="bg-gray-100">
            <th className="py-2 px-4 border-b">عنوان صفحه</th>
            <th className="py-2 px-4 border-b">آدرس</th>
            <th className="py-2 px-4 border-b">بازدید</th>
            <th className="py-2 px-4 border-b">آخرین بازدید</th>
          </tr>
        </thead>
        <tbody>
          {currentViews.map((pv) => (
            <tr key={pv.url} className="hover:bg-gray-50">
              <td className="py-2 px-4 border-b">{pv.title || "-"}</td>
              <td className="py-2 px-4 border-b">{pv.url}</td>
              <td className="py-2 px-4 border-b">{pv.views}</td>
              <td className="py-2 px-4 border-b">
                {new Date(pv.lastViewed).toLocaleString("fa-IR")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Pagination */}
      <div className="flex justify-center items-center mt-4 gap-2">
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
          <button
            key={num}
            onClick={() => setCurrentPage(num)}
            className={`px-2 rounded border ${
              currentPage === num
                ? "bg-[#D3D9F9] text-gray-700 "
                : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
            }`}
          >
            {num}
          </button>
        ))}
      </div>
    </div>
  );
}
