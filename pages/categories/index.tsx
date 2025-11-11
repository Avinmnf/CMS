"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminLayout from "../../layout/AdminLayout";
import {
  FaPlus,
  FaEdit,
  FaTrash,
  FaEye,
  FaSearch,
  FaFilter,
  FaSort,
  FaFolder,
  FaCalendar,
} from "react-icons/fa";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import Image from "next/image";
import ConfirmModal from "@/components/ui/ConfirmModal";

type Post = {
  id: string;
  slug: string;
  title: string;
  seoDescription?: string;
  createdAt?: string;
  imageUrl?: string;
  imageAlt?: string;
};

export default function PostsTable() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [sortField, setSortField] = useState<"title" | "createdAt">(
    "createdAt"
  );
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const router = useRouter();

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "list" }),
      });
      const data = await res.json();
      const postsData = data.categories || [];

      // Sort by creation date (newest first)
      const sortedPosts = postsData.sort(
        (a: Post, b: Post) =>
          new Date(b.createdAt || "").getTime() -
          new Date(a.createdAt || "").getTime()
      );
      setPosts(sortedPosts);
    } catch (err) {
      console.error("Error loading posts:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  // Filter and sort posts
  const filteredPosts = posts
    .filter(
      (post) =>
        post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.seoDescription?.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      let aValue: any = a[sortField];
      let bValue: any = b[sortField];

      if (sortField === "createdAt") {
        aValue = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        bValue = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      }

      if (aValue === undefined || aValue === null)
        return sortDirection === "asc" ? -1 : 1;
      if (bValue === undefined || bValue === null)
        return sortDirection === "asc" ? 1 : -1;

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredPosts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredPosts.map((post) => post.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const deletePost = async () => {
    if (!deleteId) return;

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", id: deleteId }),
      });

      if (res.ok) {
        alert("✅ دسته‌بندی با موفقیت حذف شد");
        fetchPosts();
      } else {
        alert("❌ حذف ناموفق بود");
      }
    } catch (err) {
      console.error(err);
      alert("❌ خطا در سرور");
    }

    setIsModalOpen(false);
    setDeleteId(null);
  };

  const deleteSelected = async () => {
    if (selectedIds.length === 0) return;

    try {
      for (const id of selectedIds) {
        await fetch("/api/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "delete", id }),
        });
      }
      alert(`✅ ${selectedIds.length} دسته‌بندی با موفقیت حذف شد`);
      setSelectedIds([]);
      fetchPosts();
    } catch (err) {
      console.error(err);
      alert("❌ خطا در حذف دسته‌جمعی");
    }
  };

  const handleSort = (field: "title" | "createdAt") => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortableHeader = ({
    field,
    children,
  }: {
    field: "title" | "createdAt";
    children: React.ReactNode;
  }) => (
    <div
      className="flex items-center justify-center gap-2 cursor-pointer hover:text-gray-900 transition-colors"
      onClick={() => handleSort(field)}
    >
      {children}
      <FaSort
        className={`text-gray-400 text-xs ${
          sortField === field ? "text-blue-500" : ""
        }`}
      />
    </div>
  );

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-50/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header Section */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  مدیریت دسته بندی محتوا
                </h1>
                <p className="mt-2 text-sm text-gray-600">
                  سازماندهی و مدیریت دسته‌بندی‌های محتوایی
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                {selectedIds.length > 0 && (
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          `آیا از حذف ${selectedIds.length} دسته‌بندی انتخاب شده اطمینان دارید؟`
                        )
                      ) {
                        deleteSelected();
                      }
                    }}
                    className="flex items-center justify-center gap-2 bg-red-500 text-white px-6 py-3 rounded-xl shadow-sm hover:bg-red-600 transition-all duration-200 font-medium"
                  >
                    <FaTrash className="text-sm" />
                    حذف {selectedIds.length} دسته‌بندی
                  </button>
                )}

                <button
                  onClick={() => router.push("/categories/add")}
                  className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-xl shadow-sm hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium"
                >
                  <FaPlus className="text-sm" />
                  افزودن دسته‌بندی جدید
                </button>
              </div>
            </div>
          </div>

          {/* Search Section */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1 relative">
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                  <FaSearch />
                </div>
                <input
                  type="text"
                  placeholder="جستجو بر اساس عنوان یا توضیحات..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pr-10 pl-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                />
              </div>
            </div>
          </div>

          {/* Table Section */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {/* Table Header with Stats */}
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium text-gray-700">
                    {filteredPosts.length} دسته‌بندی
                  </span>
                  {selectedIds.length > 0 && (
                    <span className="text-sm text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                      {selectedIds.length} مورد انتخاب شده
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <Table className="min-w-full">
                <TableHeader className="bg-gray-50/80">
                  <TableRow className="border-b border-gray-100">
                    <TableCell isHeader className="px-6 py-4 text-center w-12">
                      <input
                        type="checkbox"
                        checked={
                          selectedIds.length > 0 &&
                          selectedIds.length === filteredPosts.length
                        }
                        onChange={toggleSelectAll}
                        className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                      />
                    </TableCell>
                    <TableCell
                      isHeader
                      className="px-6 py-4 text-center font-semibold text-gray-700"
                    >
                      <div className="flex items-center justify-center gap-2">
                        <FaFolder className="text-gray-400 text-sm" />
                        تصویر
                      </div>
                    </TableCell>
                    <TableCell
                      isHeader
                      className="px-6 py-4 text-right font-semibold text-gray-700"
                    >
                      <SortableHeader field="title">
                        عنوان دسته‌بندی
                      </SortableHeader>
                    </TableCell>
                    <TableCell
                      isHeader
                      className="px-6 py-4 text-right font-semibold text-gray-700"
                    >
                      توضیحات SEO
                    </TableCell>
                    <TableCell
                      isHeader
                      className="px-6 py-4 text-right font-semibold text-gray-700"
                    >
                      <SortableHeader field="createdAt">
                        <div className="flex items-center justify-end gap-2">
                          <FaCalendar className="text-gray-400 text-sm" />
                          تاریخ ایجاد
                        </div>
                      </SortableHeader>
                    </TableCell>
                    <TableCell
                      isHeader
                      className="px-6 py-4 text-center font-semibold text-gray-700"
                    >
                      عملیات
                    </TableCell>
                  </TableRow>
                </TableHeader>

                <TableBody className="divide-y divide-gray-100">
                  {loading ? (
                    <TableRow>
                      <TableCell className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center gap-3">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                          <span className="text-gray-500">
                            در حال بارگذاری دسته‌بندی‌ها...
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : filteredPosts.length === 0 ? (
                    <TableRow>
                      <TableCell className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center gap-3 text-gray-500">
                          <FaFolder className="text-3xl opacity-50" />
                          <span className="text-lg">دسته‌بندی‌ای یافت نشد</span>
                          {searchTerm && (
                            <button
                              onClick={() => setSearchTerm("")}
                              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                            >
                              پاک کردن جستجو
                            </button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredPosts.map((post) => (
                      <TableRow
                        key={post.id}
                        className="hover:bg-gray-50/50 transition-colors duration-150 border-b border-gray-100 last:border-b-0"
                      >
                        <TableCell className="px-6 py-4 text-center">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(post.id)}
                            onChange={() => toggleSelectOne(post.id)}
                            className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                          />
                        </TableCell>
                        <TableCell className="px-6 py-4 text-center">
                          <div className="flex justify-center">
                            {post.imageUrl ? (
                              <Image
                                width={50}
                                height={50}
                                src={post.imageUrl}
                                alt={post.imageAlt || "دسته‌بندی"}
                                className="rounded-lg object-cover border-2 border-white shadow-sm w-12 h-12"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center border-2 border-white shadow-sm">
                                <FaFolder className="text-gray-400 text-lg" />
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-right">
                          <div className="font-medium text-gray-900">
                            {post.title}
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-right">
                          <div
                            className="text-gray-600 text-sm max-w-[300px] truncate"
                            title={post.seoDescription}
                          >
                            {post.seoDescription || "-"}
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-center">
                          <div className="text-gray-600 text-sm">
                            {post.createdAt
                              ? new Date(post.createdAt).toLocaleDateString(
                                  "fa-IR"
                                )
                              : "-"}
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <div className="flex items-center justify-center gap-3">
                            <button
                              onClick={() =>
                                window.open(
                                  `https://webofen.com/articles/${post.slug}`,
                                  "_blank"
                                )
                              }
                              className="flex items-center gap-1.5 text-green-600 hover:text-green-700 p-2 rounded-lg hover:bg-green-50 transition-all duration-200"
                              title="مشاهده"
                            >
                              <FaEye className="text-sm" />
                            </button> 


                            <button
                              onClick={() =>
                                window.open(
                                  `/categories/edit/${post.id}`,
                                  "_blank"
                                )
                              }
                              className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 p-2 rounded-lg hover:bg-blue-50 transition-all duration-200"
                              title="ویرایش"
                            >
                              <FaEdit className="text-sm" />
                            </button>

                            <button
                              onClick={() => {
                                setDeleteId(post.id);
                                setIsModalOpen(true);
                              }}
                              className="flex items-center gap-1.5 text-red-600 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 transition-all duration-200"
                              title="حذف"
                            >
                              <FaTrash className="text-sm" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isModalOpen}
        message="آیا از حذف این دسته‌بندی اطمینان دارید؟ این عمل غیرقابل بازگشت است."
        onConfirm={deletePost}
        onCancel={() => {
          setIsModalOpen(false);
          setDeleteId(null);
        }}
      />
    </AdminLayout>
  );
}
