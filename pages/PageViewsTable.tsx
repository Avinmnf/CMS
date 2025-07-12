import { useEffect, useState } from 'react';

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
  const itemsPerPage = 10;

  useEffect(() => {
    fetch('/api/page-views-report')
      .then((res) => res.json())
      .then((result) => {
        setData(result);
        setLoading(false);
      });
  }, []);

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
            </tr>
          </thead>
          <tbody>
            {currentData.map(([url, info]) => (
              <tr key={url} className="border-t">
                <td className="px-4 py-2 text-blue-600 break-words text-center">{url}</td>
                <td className="px-4 py-2 border-r text-center">{info.title || '-'}</td>
                <td className="px-4 py-2 border-r text-center">{info.count || 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* pagination controls */}
      <div className="mt-4 flex justify-center items-center gap-2">
        <button
          disabled={currentPage === 1}
          onClick={() => setCurrentPage((p) => p - 1)}
          className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 disabled:opacity-50"
        >
          قبلی
        </button>
        <span className="px-2">
          صفحه {currentPage} از {totalPages}
        </span>
        <button
          disabled={currentPage === totalPages}
          onClick={() => setCurrentPage((p) => p + 1)}
          className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 disabled:opacity-50"
        >
          بعدی
        </button>
      </div>
    </div>
  );
}
