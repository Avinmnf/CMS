import { useState, ChangeEvent, KeyboardEvent, useEffect } from "react";
import type React from "react";
import AdminLayout from "../layout/AdminLayout";


const TagPage = () => {
  // بارگذاری تگ‌ها از localStorage در زمان شروع
  const [tags, setTags] = useState<string[]>(() => {
    const savedTags = localStorage.getItem("tags");
    return savedTags ? JSON.parse(savedTags) : [];
  });
  const [newTag, setNewTag] = useState<string>("");

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setNewTag(e.target.value);
  };

  const addTag = () => {
    const trimmed = newTag.trim();
    if (trimmed && !tags.includes(trimmed)) {
      const updatedTags = [...tags, trimmed];
      setTags(updatedTags);
      // ذخیره تگ‌های جدید در localStorage
      localStorage.setItem("tags", JSON.stringify(updatedTags));
      setNewTag("");
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      addTag();
    }
  };

  const removeTag = (index: number) => {
    const updatedTags = [...tags];
    updatedTags.splice(index, 1);
    setTags(updatedTags);
    // ذخیره تغییرات در localStorage
    localStorage.setItem("tags", JSON.stringify(updatedTags));
  };

  useEffect(() => {
    // وقتی که کامپوننت بارگذاری می‌شود، تگ‌ها از localStorage خوانده می‌شوند
    const savedTags = localStorage.getItem("tags");
    if (savedTags) {
      setTags(JSON.parse(savedTags));
    }
  }, []);

  return (
    <AdminLayout>
    <div className="p-6 bg-gray-50 min-h-screen">
      <h1 className="text-2xl font-bold mb-6 text-gray-800">مدیریت تگ‌ها</h1>

  
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          type="text"
          value={newTag}
          onChange={handleChange}
          onKeyDown={handleKeyDown} // اضافه کردن رویداد کیبورد
          className="w-full sm:w-64 px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
          placeholder="تگ جدید را وارد کنید..."
        />
        <button
          onClick={addTag}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition"
        >
          افزودن تگ
        </button>
      </div>

      {/* لیست تگ‌ها */}
      <div className="bg-white p-4 rounded-lg shadow-md">
        {tags.length === 0 ? (
          <p className="text-gray-500">تگی ثبت نشده است.</p>
        ) : (
          <ul className="space-y-2">
            {tags.map((tag, index) => (
              <li key={index} className="flex justify-between items-center border-b pb-2">
                <span className="text-gray-800">{tag}</span>
                <button
                  onClick={() => removeTag(index)}
                  className="text-red-500 hover:text-red-700 text-sm"
                >
                  حذف
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
    </AdminLayout>
  );
};

export default TagPage;
