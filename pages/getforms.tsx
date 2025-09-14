'use client';
import { useEffect, useState } from "react";
import AdminLayout from "@/layout/AdminLayout";
import { FaTrash, FaEdit, FaSave, FaTimes } from "react-icons/fa";

type FormItem = {
  id: string;
  label: string;
  type: string;
  content: string; // هنوز توی مدل هست، فقط نمایش داده نمی‌شود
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

  const [editingFormId, setEditingFormId] = useState<string | null>(null);
  const [editFormTitle, setEditFormTitle] = useState<string>("");

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingItemData, setEditingItemData] = useState<{ label: string; content: string }>({
    label: "",
    content: "",
  });

  const [formSubmissions, setFormSubmissions] = useState<Record<string, Record<string, string>[]>>({});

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
        const normalized: FormData[] = data.data.map((form: any) => ({
          ...form,
          items: form.items.map((i: any) => ({
            id: i.id,
            label: i.label || "",
            type: i.type || "text",
            content: i.content || "",
            children: i.children || [],
          })),
        }));
        setForms(normalized);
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

  const handleDeleteForm = async (formId: string) => {
    if (!window.confirm("آیا از حذف کل این فرم مطمئن هستید؟")) return;
    try {
      const res = await fetch(`/api/form?formId=${encodeURIComponent(formId)}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setForms((prev) => prev.filter((form) => form.id !== formId));
        setFormSubmissions((prev) => {
          const copy = { ...prev };
          delete copy[formId];
          return copy;
        });
      } else {
        alert("خطا در حذف فرم: " + (data.error || "نامشخص"));
      }
    } catch (err) {
      console.error(err);
      alert("خطا در اتصال به سرور");
    }
  };

  const handleDeleteItem = async (formId: string, itemId: string) => {
    if (!window.confirm("آیا از حذف این آیتم مطمئن هستید؟")) return;
    try {
      const res = await fetch(`/api/form?itemId=${encodeURIComponent(itemId)}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setForms((prev) =>
          prev.map((form) =>
            form.id !== formId ? form : { ...form, items: form.items.filter((item) => item.id !== itemId) }
          )
        );
        setEditingItemId(null);
      } else {
        alert("خطا در حذف آیتم: " + (data.error || "نامشخص"));
      }
    } catch (err) {
      console.error(err);
      alert("خطا در اتصال به سرور");
    }
  };

  const startEditForm = (formId: string, title: string) => {
    setEditingFormId(formId);
    setEditFormTitle(title);
  };

  const saveFormTitle = async (formId: string) => {
    try {
      const res = await fetch("/api/form", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formId, title: editFormTitle }),
      });
      const data = await res.json();
      if (data.success) {
        setForms((prev) =>
          prev.map((f) => (f.id === formId ? { ...f, title: editFormTitle } : f))
        );
        setEditingFormId(null);
      } else {
        alert("خطا در ویرایش فرم: " + (data.error || "نامشخص"));
      }
    } catch (err) {
      console.error(err);
      alert("خطا در اتصال به سرور");
    }
  };

  const startEditItem = (item: FormItem) => {
    setEditingItemId(item.id);
    setEditingItemData({ label: item.label, content: item.content }); // اصلاح شد
  };

  const saveItem = async (formId: string, itemId: string) => {
    if (!editingItemId || editingItemId !== itemId) return;
    const itemData = editingItemData;

    try {
      const res = await fetch("/api/form", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, label: itemData.label, content: itemData.content }),
      });
      const data = await res.json();

      if (data.success) {
        setForms((prev) =>
          prev.map((form) =>
            form.id === formId
              ? {
                  ...form,
                  items: form.items.map((i) =>
                    i.id === itemId
                      ? {
                          ...i,
                          label: itemData.label,
                          content: itemData.content, // فقط مقدار جدید بذار
                        }
                      : i
                  ),
                }
              : form
          )
        );
        setEditingItemId(null);
        setEditingItemData({ label: "", content: "" });
      } else {
        alert("خطا در ویرایش آیتم: " + (data.error || "نامشخص"));
      }
    } catch (err) {
      console.error(err);
      alert("خطا در اتصال به سرور");
    }
  };

  const fetchFormSubmissions = async (formId: string) => {
    if (!formId) return;
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formId }),
      });

      const data = await res.json();
      if (data.success) {
        setFormSubmissions(prev => ({ ...prev, [formId]: data.submissions }));
      } else {
        alert("خطا در گرفتن مقادیر کاربران: " + (data.error || "نامشخص"));
      }
    } catch (err) {
      console.error(err);
      alert("خطا در اتصال به سرور");
    }
  };

  const renderItems = (items: FormItem[], formId: string, level = 0) => {
    return items.map((item) => {
      const isEditing = editingItemId === item.id;

      return (
        <div key={item.id} style={{ marginLeft: level * 20 }}>
          <div className="p-3 border rounded-lg bg-gray-50 mb-2 flex justify-between items-start">
            <div>
              {isEditing ? (
                <div className="flex flex-col gap-1">
                  <input
                    type="text"
                    value={editingItemData.label}
                    onChange={(e) =>  
                      setEditingItemData((prev) => ({
                        ...prev,
                        label: e.target.value,
                      }))
                    }
                    className="border px-2 py-1 rounded mb-1"
                  />
                  
                </div>
              ) : (
                <>
                  <span className="font-medium text-gray-700">{item.label}</span>
                  {item.content && (
                   <p className="text-gray-600 mt-1 whitespace-pre-wrap break-words">
                    {item.content}
                  </p>

                  )}
                </>
              )}
            </div>

            <div className="flex gap-2">
              {isEditing ? (
                <>
                  <button
                    onClick={() => saveItem(formId, item.id)}
                    className="text-green-500 hover:text-green-700"
                  >
                    <FaSave />
                  </button>
                  <button
                    onClick={() => setEditingItemId(null)}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <FaTimes />
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => startEditItem(item)}
                    className="text-blue-500 hover:text-blue-700"
                  >
                    <FaEdit />
                  </button>
                  <button
                    onClick={() => handleDeleteItem(formId, item.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <FaTrash />
                  </button>
                </>
              )}
            </div>
          </div>

          {item.children && item.children.length > 0 &&
            renderItems(item.children, formId, level + 1)}
        </div>
      );
    });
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
          {forms.map((form) => {
            const isEditingForm = editingFormId === form.id;
            return (
              <div
                key={form.id}
                className="bg-white shadow rounded-2xl p-5 border border-gray-200 hover:shadow-lg transition"
              >
                <div className="mb-4 border-b pb-2 flex justify-between items-center">
                  {isEditingForm ? (
                    <div className="flex gap-2 items-center">
                      <input
                        type="text"
                        value={editFormTitle}
                        onChange={(e) => setEditFormTitle(e.target.value)}
                        className="border px-2 py-1 rounded"
                      />
                      <button
                        onClick={() => saveFormTitle(form.id)}
                        className="text-green-500 hover:text-green-700"
                      >
                        <FaSave />
                      </button>
                      <button
                        onClick={() => setEditingFormId(null)}
                        className="text-gray-500 hover:text-gray-700"
                      >
                        <FaTimes />
                      </button>
                    </div>
                  ) : (
                    <div className="flex justify-between w-full items-center">
                      <p className="font-semibold text-lg text-blue-600">{form.title}</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => startEditForm(form.id, form.title)}
                          className="text-blue-500 hover:text-blue-700"
                        >
                          <FaEdit />
                        </button>
                        <button
                          onClick={() => handleDeleteForm(form.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <FaTrash />
                        </button>
                        <button
                          onClick={() => fetchFormSubmissions(form.id)}
                          className="text-purple-500 hover:text-purple-700"
                        >
                          نمایش مقادیر کاربران
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {form.items.length > 0 ? (
                  renderItems(form.items, form.id, 0)
                ) : (
                  <div className="text-gray-500 text-center">این فرم هنوز آیتمی ندارد.</div>
                )}

                {formSubmissions[form.id] && formSubmissions[form.id].length > 0 && (
                  <div className="mt-4 p-4 border rounded-lg bg-gray-50">
                    <h3 className="font-bold mb-2 text-gray-700">مقادیر کاربران</h3>
                    {formSubmissions[form.id].map((submission, index) => (
                      <div key={index} className="mb-2">
                        <p className="font-semibold">کاربر {index + 1}:</p>
                        {Object.entries(submission).map(([key, value]) => (
                          <div key={key} className="flex justify-between border-b py-1">
                            <span className="text-gray-600">{key}</span>
                            <span className="text-gray-800">{value}</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
