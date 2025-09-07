"use client";
import { useEffect, useState } from "react";
import AdminLayout from "@/layout/AdminLayout";

type FormItem = {
  id: string;
  label: string;
  type: string;
  content?: string;
};

type FormData = {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  items: FormItem[];
};

export default function FormsPage() {
  const [forms, setForms] = useState<FormData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchForms = async () => {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch("/api/getform", { cache: "no-store" });
        const data = await res.json();

        if (data.success) {
          setForms(data.data);
        } else {
          setError("خطا در گرفتن فرم‌ها");
          console.error(data.error);
        }
      } catch (err) {
        setError("خطا در اتصال به سرور");
        console.error("Fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchForms();
  }, []);

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">📋 لیست فرم‌ها</h1>

      {loading && <div className="text-gray-500">در حال بارگذاری...</div>}
      {error && <div className="text-red-500 mb-4">{error}</div>}

      {!loading && !error && forms.length === 0 && (
        <div className="p-6 bg-gray-100 rounded-lg text-center text-gray-600">
          هنوز هیچ فرمی ذخیره نشده است.
        </div>
      )}

      {!loading && !error && forms.length > 0 && (
        <div className="space-y-6">
          {forms.map((form) => (
            <div
              key={form.id}
              className="bg-white shadow rounded-2xl p-5 border border-gray-200 hover:shadow-lg transition"
            >
              <div className="flex justify-between items-center mb-4">
                <div>
                  <p className="font-semibold text-gray-800">
                    فرم: {form.title} (ID: {form.id})
                  </p>
                  {form.description && (
                    <p className="text-gray-500 text-sm">{form.description}</p>
                  )}
                  <p className="text-gray-400 text-xs">
                    ⏰ {new Date(form.createdAt).toLocaleString("fa-IR")}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {form.items.length === 0 && (
                  <div className="col-span-2 text-gray-500 text-sm">
                    هیچ آیتمی برای این فرم ثبت نشده است.
                  </div>
                )}
                {form.items.map((item) => (
                  <div key={item.id} className="p-3 border rounded-lg bg-gray-50">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-medium text-gray-700">{item.label}</span>
                      <span className="px-2 py-0.5 text-xs rounded bg-blue-100 text-blue-600">
                        {item.type}
                      </span>
                    </div>
                    {item.content && (
                      <div className="text-gray-600 text-sm whitespace-pre-line">
                        {item.content}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
