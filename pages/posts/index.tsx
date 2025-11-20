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
  FaFileAlt,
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
  seoDescription?: string | null;
  createdAt?: string;
  imageUrl?: string | null;
  imageAlt?: string | null;
  status?: "draft" | "published" | "scheduled" | null;
};
const siteUrl = process.env.NEXT_PUBLIC_WEBOFEN || "";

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

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [postsPerPage] = useState(30);

  const router = useRouter();

  // گرفتن لیست پست‌ها
  const fetchPosts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/posts");
      const data = await res.json();
      const postsData = Array.isArray(data) ? data : data.posts || [];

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

  // Pagination logic
  const indexOfLastPost = currentPage * postsPerPage;
  const indexOfFirstPost = indexOfLastPost - postsPerPage;
  const currentPosts = filteredPosts.slice(indexOfFirstPost, indexOfLastPost);
  const totalPages = Math.ceil(filteredPosts.length / postsPerPage);

  // Change page
  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  const toggleSelectAll = () => {
    if (selectedIds.length === currentPosts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(currentPosts.map((post) => post.id));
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
      const res = await fetch(`/api/posts?id=${deleteId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        alert("✅ پست با موفقیت حذف شد");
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
      const res = await fetch(`/api/posts?ids=${selectedIds.join(",")}`, {
        method: "DELETE",
      });

      if (res.ok) {
        alert(`✅ ${selectedIds.length} پست با موفقیت حذف شد`);
        setSelectedIds([]);
        fetchPosts();
      } else {
        alert("❌ حذف ناموفق بود");
      }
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

  // Generate page numbers for pagination
  const getPageNumbers = () => {
    const pageNumbers = [];
    const maxPagesToShow = 5;

    if (totalPages <= maxPagesToShow) {
      for (let i = 1; i <= totalPages; i++) {
        pageNumbers.push(i);
      }
    } else {
      const startPage = Math.max(
        1,
        currentPage - Math.floor(maxPagesToShow / 2)
      );
      const endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);

      for (let i = startPage; i <= endPage; i++) {
        pageNumbers.push(i);
      }
    }

    return pageNumbers;
  };

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-50/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header Section */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  مدیریت پست‌ها
                </h1>
                <p className="mt-2 text-sm text-gray-600">
                  سازماندهی و مدیریت پست‌های وبسایت
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                {selectedIds.length > 0 && (
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          `آیا از حذف ${selectedIds.length} پست انتخاب شده اطمینان دارید؟`
                        )
                      ) {
                        deleteSelected();
                      }
                    }}
                    className="flex items-center justify-center gap-2 bg-red-500 text-white px-6 py-3 rounded-xl shadow-sm hover:bg-red-600 transition-all duration-200 font-medium"
                  >
                    <FaTrash className="text-sm" />
                    حذف {selectedIds.length} پست
                  </button>
                )}

                <button
                  onClick={() => router.push("/posts/add")}
                  className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-xl shadow-sm hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium"
                >
                  <FaPlus className="text-sm" />
                  افزودن پست جدید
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
                    {filteredPosts.length} پست
                    {totalPages > 1 &&
                      ` (صفحه ${currentPage} از ${totalPages})`}
                  </span>
                  {selectedIds.length > 0 && (
                    <span className="text-sm text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                      {selectedIds.length} مورد انتخاب شده
                    </span>
                  )}
                </div>
                <div className="text-sm text-gray-500">
                  نمایش {indexOfFirstPost + 1}-
                  {Math.min(indexOfLastPost, filteredPosts.length)} از{" "}
                  {filteredPosts.length}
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
                          selectedIds.length === currentPosts.length
                        }
                        onChange={toggleSelectAll}
                        className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                      />
                    </TableCell>
                    <TableCell
                      isHeader
                      className="px-6 py-4 text-center font-semibold text-gray-700 w-16"
                    >
                      #
                    </TableCell>
                    <TableCell
                      isHeader
                      className="px-6 py-4 text-center font-semibold text-gray-700"
                    >
                      <div className="flex items-center justify-center gap-2">
                        <FaFileAlt className="text-gray-400 text-sm" />
                        تصویر
                      </div>
                    </TableCell>
                    <TableCell
                      isHeader
                      className="px-6 py-4 text-right font-semibold text-gray-700"
                    >
                      <SortableHeader field="title">عنوان پست</SortableHeader>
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
                      وضعیت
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
                            در حال بارگذاری پست‌ها...
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : currentPosts.length === 0 ? (
                    <TableRow>
                      <TableCell className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center gap-3 text-gray-500">
                          <FaFileAlt className="text-3xl opacity-50" />
                          <span className="text-lg">پستی یافت نشد</span>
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
                    currentPosts.map((post, index) => (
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
                          <div className="text-gray-500 text-sm font-medium">
                            {indexOfFirstPost + index + 1}
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-center">
                          <div className="flex justify-center">
                            {post.imageUrl ? (
                              <Image
                                width={50}
                                height={50}
                                src={post.imageUrl}
                                alt={post.imageAlt || "پست"}
                                className="rounded-lg object-cover border-2 border-white shadow-sm w-12 h-12"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center border-2 border-white shadow-sm">
                                <FaFileAlt className="text-gray-400 text-lg" />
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
                            title={post.seoDescription || ""}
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
                        <TableCell className="px-6 py-4 text-center">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              post.status === "published"
                                ? "bg-green-100 text-green-800"
                                : post.status === "draft"
                                ? "bg-yellow-100 text-yellow-800"
                                : post.status === "scheduled"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {post.status === "published"
                              ? "منتشر شده"
                              : post.status === "draft"
                              ? "پیش‌ نویس"
                              : post.status === "scheduled"
                              ? "زمان‌ بندی شده"
                              : "نامشخص"}
                          </span>
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <div className="flex items-center justify-center gap-3">
                            <a
                              href={`${
                                process.env.NEXT_PUBLIC_WEBSITE_URL || ""
                              }/articles/${post.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1.5 text-green-600 hover:text-green-700 p-2 rounded-lg hover:bg-green-50 transition-all duration-200"
                              title="مشاهده"
                            >
                              <FaEye className="text-sm" />
                            </a>

                            <button
                              onClick={() =>
                                window.open(`/posts/edit/${post.id}`, "_blank")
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

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-500">
                    نمایش {indexOfFirstPost + 1}-
                    {Math.min(indexOfLastPost, filteredPosts.length)} از{" "}
                    {filteredPosts.length} پست
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => paginate(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                        currentPage === 1
                          ? "text-gray-400 cursor-not-allowed"
                          : "text-gray-700 hover:bg-white hover:shadow-sm border border-transparent hover:border-gray-200"
                      }`}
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
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                      قبلی
                    </button>

                    <div className="flex items-center gap-1">
                      {getPageNumbers().map((number) => (
                        <button
                          key={number}
                          onClick={() => paginate(number)}
                          className={`w-8 h-8 rounded-lg text-sm font-medium transition-all duration-200 ${
                            currentPage === number
                              ? "bg-blue-600 text-white shadow-sm"
                              : "text-gray-700 hover:bg-white hover:shadow-sm border border-transparent hover:border-gray-200"
                          }`}
                        >
                          {number}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() =>
                        paginate(Math.min(totalPages, currentPage + 1))
                      }
                      disabled={currentPage === totalPages}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                        currentPage === totalPages
                          ? "text-gray-400 cursor-not-allowed"
                          : "text-gray-700 hover:bg-white hover:shadow-sm border border-transparent hover:border-gray-200"
                      }`}
                    >
                      بعدی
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
                          d="M15 19l-7-7 7-7"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isModalOpen}
        message="آیا از حذف این پست اطمینان دارید؟ این عمل غیرقابل بازگشت است."
        onConfirm={deletePost}
        onCancel={() => {
          setIsModalOpen(false);
          setDeleteId(null);
        }}
      />
    </AdminLayout>
  );
}
