import { useEffect, useState } from 'react';

type UrlView = {
  url: string;
  count: number;
};

export default function UrlViewsTable() {
  const [data, setData] = useState<UrlView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/get-views-by-url')
      .then(res => res.json())
      .then(json => {
        if (Array.isArray(json.views)) {
          setData(json.views);
        } else {
          console.error('Invalid response:', json);
          setError('داده نامعتبر است');
          setData([]);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError('خطا در دریافت داده');
        setLoading(false);
      });
  }, []);

  if (loading) return <div>در حال بارگذاری...</div>;
  if (error) return <div className="text-red-600">{error}</div>;

  return (
    <div className="overflow-x-auto bg-white shadow rounded p-4" dir="rtl">
      <h2 className="text-lg font-semibold mb-4 text-right">بازدید صفحات بر اساس URL</h2>
      <table className="min-w-full text-sm text-right border">
        <thead className="bg-gray-100">
          <tr>
            <th className="px-4 py-2 border">آدرس صفحه</th>
            <th className="px-4 py-2 border">تعداد بازدید</th>
          </tr>
        </thead>
        <tbody>
          {data.length === 0 && (
            <tr>
              <td colSpan={2} className="px-4 py-2 text-center">داده‌ای یافت نشد</td>
            </tr>
          )}
          {data.map((item) => (
            <tr key={item.url} className="border-b">
              <td className="px-4 py-2 border">{item.url}</td>
              <td className="px-4 py-2 border">{item.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
