"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminLayout from "@/layout/AdminLayout";
import {
  FaPlus,
  FaTrash,
  FaEye,
  FaEdit,
  FaSearch,
  FaBox,
  FaCalendar,
  FaFolder,
} from "react-icons/fa";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Image from "next/image";

type Variant = {
  price: number;
  stock: number;
};

type ProductCategory = {
  id: string;
  title: string;
  slug: string;
  variants: Variant[];
  imageUrl?: string | null;
  createdAt?: string;
};

export default function ProductsTable() {
  const endpoint = "/api/product-categories";
  const [products, setProducts] = useState<ProductCategory[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<ProductCategory[]>(
    []
  );
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const router = useRouter();

  const fetchProducts = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error("خطا در دریافت دسته‌بندی‌ها");
      const data: ProductCategory[] = await res.json();
      const sortedProducts = data.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA; // جدیدترین اول
      });

      setProducts(sortedProducts);
      setFilteredProducts(sortedProducts);
    } catch (err: any) {
      setError(err.message || "خطا در ارتباط با سرور");
      setProducts([]);
      setFilteredProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredProducts(products);
      return;
    }
    const matches = products.filter((product) =>
      product.title.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredProducts(matches);
  }, [searchTerm, products]);

  function normalizeImageUrl(url?: string) {
    if (!url) return "/noimage.jpg";
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    const cleanedUrl = url.replace(/^\/+/, "");
    return cleanedUrl.startsWith("uploads/")
      ? `/${cleanedUrl}`
      : `/uploads/${cleanedUrl}`;
  }

  const deleteProduct = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch(endpoint, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deleteId }),
      });
      if (!res.ok) throw new Error("حذف انجام نشد");
      fetchProducts();
    } catch (err) {
      alert("❌ حذف دسته‌بندی انجام نشد");
      console.error(err);
    } finally {
      setIsModalOpen(false);
      setDeleteId(null);
    }
  };

  const deleteSelectedProducts = async () => {
    try {
      for (const id of selectedIds) {
        await fetch(endpoint, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id }),
        });
      }
      fetchProducts();
      setSelectedIds(new Set());
      setIsBulkDeleteModalOpen(false);
    } catch (err) {
      alert("❌ حذف دسته‌بندی‌ها انجام نشد");
      console.error(err);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredProducts.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredProducts.map((p) => p.id)));
    }
  };

  const toggleSelectProduct = (id: string) => {
    setSelectedIds((prev) => {
      const copy = new Set(prev);
      if (copy.has(id)) {
        copy.delete(id);
      } else {
        copy.add(id);
      }
      return copy;
    });
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="min-h-screen bg-gray-50/30 flex items-center justify-center">
          <div className="flex flex-col items-center justify-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="text-gray-500">
              در حال بارگذاری دسته‌بندی‌ها...
            </span>
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="min-h-screen bg-gray-50/30 flex items-center justify-center">
          <div className="text-red-600 text-center font-semibold">{error}</div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-50/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header Section */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  مدیریت دسته‌بندی محصولات
                </h1>
                <p className="mt-2 text-sm text-gray-600">
                  سازماندهی و مدیریت دسته‌بندی‌های محصولات
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                {selectedIds.size > 0 && (
                  <button
                    onClick={() => setIsBulkDeleteModalOpen(true)}
                    className="flex items-center justify-center gap-2 bg-red-500 text-white px-6 py-3 rounded-xl shadow-sm hover:bg-red-600 transition-all duration-200 font-medium"
                  >
                    <FaTrash className="text-sm" />
                    حذف {selectedIds.size} دسته‌بندی
                  </button>
                )}

                <button
                  onClick={() => router.push("product-category/add")}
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
                  placeholder="جستجو بر اساس عنوان دسته‌بندی..."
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
                    {filteredProducts.length} دسته‌بندی
                  </span>
                  {selectedIds.size > 0 && (
                    <span className="text-sm text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                      {selectedIds.size} مورد انتخاب شده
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
                          selectedIds.size > 0 &&
                          selectedIds.size === filteredProducts.length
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
                        <FaBox className="text-gray-400 text-sm" />
                        تصویر
                      </div>
                    </TableCell>
                    <TableCell
                      isHeader
                      className="px-6 py-4 text-right font-semibold text-gray-700"
                    >
                      <div className="flex items-center justify-center gap-2">
                        <FaFolder className="text-gray-400 text-sm" />
                        عنوان دسته‌بندی
                      </div>
                    </TableCell>
                    <TableCell
                      isHeader
                      className="px-6 py-4 text-right font-semibold text-gray-700"
                    >
                      <div className="flex items-center justify-center gap-2">
                        <FaCalendar className="text-gray-400 text-sm" />
                        تاریخ ایجاد
                      </div>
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
                  {filteredProducts.length === 0 ? (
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
                    filteredProducts.map((product) => (
                      <TableRow
                        key={product.id}
                        className="hover:bg-gray-50/50 transition-colors duration-150 border-b border-gray-100 last:border-b-0"
                      >
                        <TableCell className="px-6 py-4 text-center">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(product.id)}
                            onChange={() => toggleSelectProduct(product.id)}
                            className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                          />
                        </TableCell>
                        <TableCell className="px-6 py-4 text-center">
                          <div className="flex justify-center">
                            {product.imageUrl ? (
                              <Image
                                width={50}
                                height={50}
                                src={normalizeImageUrl(
                                  product.imageUrl ?? undefined
                                )}
                                alt={product.title}
                                className="rounded-lg object-cover border-2 border-white shadow-sm w-12 h-12"
                                onError={(e) => {
                                  e.currentTarget.src = "/noimage.jpg";
                                }}
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center border-2 border-white shadow-sm">
                                <FaFolder className="text-gray-400 text-lg" />
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-center">
                          <div className="font-medium text-gray-900">
                            {product.title}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            {product.slug}
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-center">
                          <div className="text-gray-600 text-sm">
                            {product.createdAt
                              ? new Date(product.createdAt).toLocaleDateString(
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
                                  `${process.env.NEXT_PUBLIC_WEBOFEN}/product-category/view/${product.slug}`,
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
                                window.open(`/product-category/edit/${product.id}`)
                              }
                              className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 p-2 rounded-lg hover:bg-blue-50 transition-all duration-200"
                              title="ویرایش"
                            >
                              <FaEdit className="text-sm" />
                            </button>

                            <button
                              onClick={() => {
                                setDeleteId(product.id);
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
        onConfirm={deleteProduct}
        onCancel={() => {
          setIsModalOpen(false);
          setDeleteId(null);
        }}
      />

      {/* Bulk Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isBulkDeleteModalOpen}
        message={`آیا از حذف ${selectedIds.size} دسته‌بندی انتخاب شده اطمینان دارید؟ این عمل غیرقابل بازگشت است.`}
        onConfirm={deleteSelectedProducts}
        onCancel={() => setIsBulkDeleteModalOpen(false)}
      />
    </AdminLayout>
  );
}
