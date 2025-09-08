"use client";
import { useEffect, useState } from "react";
import AdminLayout from "@/layout/AdminLayout";
import { FaTrash } from "react-icons/fa";

type FormItem = {
  id: string;
  label?: string;
  type?: string;
  content?: string;
  children?: FormItem[];
};

type FormData = {
  id: string;
  title: string;
  items: FormItem[];
};

export default function FormsPage() {
  const [forms, setForms] = useState<FormData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchForms();
  }, []);

  const fetchForms = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/form", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setForms(data.data);
      } else {
        setError("خطا در گرفتن فرم‌ها");
      }
    } catch (err) {
      console.error(err);
      setError("خطا در اتصال به سرور");
    } finally {
      setLoading(false);
    }
  };

  // حذف آیتم
  const handleDeleteItem = async (formId: string, itemId: string) => {
    const confirmed = window.confirm("آیا از حذف این آیتم مطمئن هستید؟");
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/form?itemId=${itemId}`, { method: "DELETE" });
      const data = await res.json();

      if (data.success) {
        setForms((prev) =>
          prev.map((form) =>
            form.id !== formId
              ? form
              : { ...form, items: form.items.filter((item) => item.id !== itemId) }
          )
        );
      } else {
        alert("خطا در حذف آیتم: " + (data.error || "نامشخص"));
      }
    } catch (err) {
      console.error(err);
      alert("خطا در اتصال به سرور");
    }
  };

  // حذف کل فرم
  const handleDeleteForm = async (formId: string) => {
    const confirmed = window.confirm("آیا از حذف کل این فرم مطمئن هستید؟");
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/form?formId=${formId}`, { method: "DELETE" });
      const data = await res.json();

      if (data.success) {
        setForms((prev) => prev.filter((form) => form.id !== formId));
      } else {
        alert("خطا در حذف فرم: " + (data.error || "نامشخص"));
      }
    } catch (err) {
      console.error(err);
      alert("خطا در اتصال به سرور");
    }
  };

  const renderItems = (items: FormItem[], formId: string, level = 0) => {
    const hiddenTypes = ["number", "text", "textarea", "email"];

    return items.map((item) => (
      <div key={item.id} style={{ marginLeft: level * 20 }}>
        <div className="p-3 border rounded-lg bg-gray-50 mb-2 flex justify-between items-start">
          <div>
            <span className="font-medium text-gray-700">
              {item.label || "بدون برچسب"}
            </span>

            {item.type && !hiddenTypes.includes(item.type) && (
              <span className="ml-2 px-2 py-0.5 text-xs rounded bg-blue-100 text-blue-600">
                {item.type}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleDeleteItem(formId, item.id)}
            className="text-red-500 hover:text-red-700"
            title="حذف آیتم"
          >
            <FaTrash />
          </button>
        </div>

        {item.children &&
          item.children.length > 0 &&
          renderItems(item.children, formId, level + 1)}
      </div>
    ));
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">لیست فرم‌ها</h1>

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
              <div className="mb-4 border-b pb-2 flex justify-between items-center">
                <p className="font-semibold text-lg text-blue-600">{form.title}</p>

                <button
                  type="button"
                  onClick={() => handleDeleteForm(form.id)}
                  className="text-red-500 hover:text-red-700"
                  title="حذف فرم"
                >
                  <FaTrash />
                </button>
              </div>

              {form.items.length > 0 ? (
                renderItems(form.items, form.id, 0)
              ) : (
                <div className="text-gray-500 text-center">
                  این فرم هنوز آیتمی ندارد.
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
