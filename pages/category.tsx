import { useState, useEffect, ChangeEvent } from "react";
import AdminLayout from "../layout/AdminLayout";


const CategoryPage = () => {
  const [categories, setCategories] = useState<any[]>([]);
  const [newCategory, setNewCategory] = useState<string>("");
  const [editCategory, setEditCategory] = useState<any | null>(null);
  const [description, setDescription] = useState<string>("");

  // دریافت کاتگوری‌ها از API
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch("/api/category");
        const data = await response.json();
        setCategories(data);
      } catch (error) {
        console.error("Error fetching categories:", error);
      }
    };
    fetchCategories();
  }, []);

  // مدیریت تغییر در input
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (editCategory) {
      setEditCategory({ ...editCategory, name: e.target.value });
    } else {
      setNewCategory(e.target.value);
    }
  };

  // مدیریت تغییر در description
  const handleDescriptionChange = (e: ChangeEvent<HTMLInputElement>) => {
    setDescription(e.target.value);
  };

  // اضافه کردن کاتگوری جدید
  const addCategory = async () => {
    try {
      const response = await fetch("/api/category", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCategory, description, isActive: true }),
      });
      const data = await response.json();
      setCategories([...categories, data]);
      setNewCategory("");
      setDescription("");
    } catch (error) {
      console.error("Error adding category:", error);
    }
  };

  // ویرایش کاتگوری
  const editCategoryHandler = async () => {
    if (editCategory) {
      try {
        const response = await fetch(`/api/category`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editCategory.id,
            name: editCategory.name,
            description,
            isActive: editCategory.isActive,
          }),
        });
        const data = await response.json();
        setCategories(
          categories.map((category) =>
            category.id === data.id ? data : category
          )
        );
        setEditCategory(null);
        setDescription("");
      } catch (error) {
        console.error("Error editing category:", error);
      }
    }
  };

  // حذف کاتگوری
  const deleteCategory = async (id: string) => {
    try {
      await fetch(`/api/categories?categoryId=${id}`, {
        method: "DELETE",
      });
      setCategories(categories.filter((category) => category.id !== id));
    } catch (error) {
      console.error("Error deleting category:", error);
    }
  };

  return (
    <AdminLayout>
    <div className="p-6 bg-gray-50 min-h-screen">
      <h1 className="text-2xl font-bold mb-6 text-gray-800">مدیریت کاتگوری‌ها</h1>

      {/* فرم افزودن یا ویرایش کاتگوری */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          type="text"
          value={editCategory ? editCategory.name : newCategory}
          onChange={handleChange}
          className="w-full sm:w-64 px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
          placeholder="کاتگوری جدید را وارد کنید..."
        />
        <input
          type="text"
          value={description}
          onChange={handleDescriptionChange}
          className="w-full sm:w-64 px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
          placeholder="توضیحات کاتگوری را وارد کنید..."
        />
        <button
          onClick={editCategory ? editCategoryHandler : addCategory}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition"
        >
          {editCategory ? "ویرایش کاتگوری" : "افزودن کاتگوری"}
        </button>
      </div>

      {/* لیست کاتگوری‌ها */}
      <div className="bg-white p-4 rounded-lg shadow-md">
        {categories.length === 0 ? (
          <p className="text-gray-500">کاتگوری‌ای ثبت نشده است.</p>
        ) : (
          <ul className="space-y-2">
            {categories.map((category) => (
              <li key={category.id} className="flex justify-between items-center border-b pb-2">
                <span className="text-gray-800">{category.name}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditCategory({ id: category.id, name: category.name, isActive: category.isActive });
                      setDescription(category.description || "");
                    }}
                    className="text-yellow-500 hover:text-yellow-700 text-sm"
                  >
                    ویرایش
                  </button>
                  <button
                    onClick={() => deleteCategory(category.id)}
                    className="text-red-500 hover:text-red-700 text-sm"
                  >
                    حذف
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
    </AdminLayout>
  );
};

export default CategoryPage;
