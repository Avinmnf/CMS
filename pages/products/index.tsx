"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/router";
import AdminLayout from "@/layout/AdminLayout";
import AverageRating from "@/components/rating/AverageRating";
import ProductManagementModal from "@/components/products/ProductManagementModal";
import {
  FaPlus,
  FaEdit,
  FaTrash,
  FaEye,
  FaSearch,
  FaFilter,
  FaSort,
  FaBox,
  FaCalendar,
  FaTag,
  FaLayerGroup,
  FaCog,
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

type AttributeValue = {
  id: string;
  value: string;
  attribute: {
    id: string;
    name: string;
  };
};

type Category = {
  id: string;
  title: string;
  attributes: {
    id: string;
    name: string;
    values: { id: string; value: string }[];
  }[];
};

type Price = {
  id: string;
  amount: number;
  priceType: string;
  currency: string;
  createdAt?: string;
};

type StockTransaction = {
  id: string;
  quantity: number;
  type: "purchase" | "sale" | "adjustment";
  date: string;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
};

type Variant = {
  id: string;
  attributeValues: AttributeValue[];
  prices?: Price[];
  stock?: number;
  stockTransactions?: StockTransaction[];
};

type Product = {
  id: string;
  title: string;
  slug: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
  galleryUrls?: string[];
  createdAt?: string;
  category: Category;
  variants: Variant[];
  status?: "published" | "draft" | "scheduled";
};

export default function ProductsTable() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [editedVariants, setEditedVariants] = useState<
    Record<string, { price: number; stock: number }>
  >({});
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<"title" | "createdAt">(
    "createdAt"
  );
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // Management modal state
  const [managementModalOpen, setManagementModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const { token, user: currentUser } = useAuth();
  const router = useRouter();

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  async function fetchProducts() {
    try {
      setLoading(true);
      const res = await fetch("/api/product-test/getProducts");
      const data = await res.json();
      const fetchedProducts: Product[] = data.products ?? [];

      const initialVariants: Record<string, { price: number; stock: number }> =
        {};
      fetchedProducts.forEach((p) => {
        p.variants.forEach((v) => {
          const latestPriceRecord = v.prices
            ?.filter((pr) => pr.priceType === "regular")
            .sort(
              (a, b) =>
                new Date(b.createdAt || 0).getTime() -
                new Date(a.createdAt || 0).getTime()
            )[0];
          const regularPrice = latestPriceRecord?.amount ?? 0;

          const totalStock =
            v.stockTransactions?.reduce(
              (sum, tx) => sum + (tx.quantity ?? 0),
              0
            ) ?? 0;

          initialVariants[v.id] = {
            price: regularPrice,
            stock: totalStock,
          };

          v.stock = totalStock;
        });
      });

      const sortedProducts = [...fetchedProducts].sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      );
      setProducts(sortedProducts);
      setEditedVariants(initialVariants);
    } catch (err) {
      setError("خطا در دریافت محصولات");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchCategories() {
    try {
      const res = await fetch("/api/product-test/categories");
      const data = await res.json();
      setCategories(data.categories ?? []);
    } catch (err) {
      console.error("خطا در دریافت دسته‌ بندی‌ ها", err);
    }
  }

  function normalizeImageUrl(url?: string) {
    if (!url) return "/noimage.jpg";
    const cleaned = url.replace(/^\/+/, "");
    return cleaned.startsWith("uploads/")
      ? `/${cleaned}`
      : `/uploads/${cleaned}`;
  }

  function getPriceRange(variants: Variant[]) {
    if (!variants.length) return "-";

    const prices: number[] = [];

    variants.forEach((variant) => {
      const regularPrices =
        variant.prices?.filter((p) => p.priceType === "regular") || [];
      const latestPrice = regularPrices.sort(
        (a, b) =>
          new Date(b.createdAt || "").getTime() -
          new Date(a.createdAt || "").getTime()
      )[0];

      if (latestPrice && typeof latestPrice.amount === "number") {
        prices.push(latestPrice.amount);
      }
    });

    if (!prices.length) return "-";

    prices.sort((a, b) => a - b);

    const min = prices[0];
    const max = prices[prices.length - 1];

    return min === max
      ? `${min.toLocaleString("fa-IR")} تومان`
      : `${min.toLocaleString("fa-IR")} - ${max.toLocaleString("fa-IR")} تومان`;
  }

  function getTotalStock(variants: Variant[]) {
    return variants.reduce((acc, v) => acc + (v.stock ?? 0), 0);
  }

  function openManagementModal(product: Product) {
    setSelectedProduct(product);
    setManagementModalOpen(true);
  }

  function closeManagementModal() {
    setManagementModalOpen(false);
    setSelectedProduct(null);
  }

  async function handleDecreaseStock(variantId: string, decreaseStock: number) {
    if (!token || !currentUser) {
      alert("لطفاً ابتدا وارد سیستم شوید!");
      return;
    }

    setSaving(true);
    try {
      // Convert decrease to negative for API
      const deltaStock = -decreaseStock;

      // Get current price for this variant
      const currentPrice = editedVariants[variantId]?.price || 0;

      const response = await fetch("/api/product-test/update-variant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          variantId,
          price: currentPrice,
          deltaStock,
          userId: currentUser.id,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Request failed");

      // Refresh products to get updated data with user information
      await fetchProducts();

      alert("✅ موجودی با موفقیت به روز شد");
    } catch (err: any) {
      console.error("❌ Error updating variant:", err.message);
      alert(`خطا در به روز رسانی موجودی: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  function toggleSelectProduct(id: string) {
    setSelectedIds((prev) => {
      const copy = new Set(prev);
      if (copy.has(id)) {
        copy.delete(id);
      } else {
        copy.add(id);
      }
      return copy;
    });
  }

  function toggleSelectAll() {
    if (selectedIds.size === filteredProducts.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredProducts.map((p) => p.id)));
    }
  }

  function normalize(str: string) {
    return str?.trim().toLowerCase().replace(/\s+/g, " ");
  }

  async function deleteProduct() {
    if (!deleteId) return;
    try {
      await fetch(`/api/product-test/products?id=${deleteId}`, {
        method: "DELETE",
      });
      await fetchProducts();
      setSelectedIds((prev) => {
        const copy = new Set(prev);
        copy.delete(deleteId);
        return copy;
      });
    } catch (err) {
      alert("❌ حذف محصول انجام نشد");
      console.error(err);
    } finally {
      setDeleteId(null);
      setIsModalOpen(false);
    }
  }

  async function deleteSelectedProducts() {
    try {
      await fetch("/api/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });
      await fetchProducts();
      setSelectedIds(new Set());
    } catch (err) {
      alert("❌ حذف گروهی نا موفق بود");
      console.error(err);
    } finally {
      setIsBulkDeleteModalOpen(false);
    }
  }

  // Filter and sort products
  const filteredProducts = products
    .filter((p) => !selectedCategoryId || p.category?.id === selectedCategoryId)
    .filter((p) => {
      const term = normalize(searchTerm);
      if (!term) return true;

      if (
        normalize(p.title).includes(term) ||
        normalize(p.slug).includes(term) ||
        p.id.includes(term)
      )
        return true;

      for (const variant of p.variants) {
        for (const attrVal of variant.attributeValues) {
          if (
            normalize(attrVal.value).includes(term) ||
            normalize(attrVal.attribute.name).includes(term)
          ) {
            return true;
          }
        }
      }
      return false;
    })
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

  if (loading) {
    return (
      <AdminLayout>
        <div className="min-h-screen bg-gray-50/30 flex items-center justify-center">
          <div className="flex flex-col items-center justify-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="text-gray-500">در حال بارگذاری محصولات...</span>
          </div>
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
                  مدیریت محصولات
                </h1>
                <p className="mt-2 text-sm text-gray-600">
                  سازماندهی و مدیریت محصولات فروشگاه
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                {selectedIds.size > 0 && (
                  <button
                    onClick={() => setIsBulkDeleteModalOpen(true)}
                    className="flex items-center justify-center gap-2 bg-red-500 text-white px-6 py-3 rounded-xl shadow-sm hover:bg-red-600 transition-all duration-200 font-medium"
                  >
                    <FaTrash className="text-sm" />
                    حذف {selectedIds.size} محصول
                  </button>
                )}

                <button
                  onClick={() => router.push("/products/add")}
                  className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-xl shadow-sm hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium"
                >
                  <FaPlus className="text-sm" />
                  افزودن محصول جدید
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter Section */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <FaFilter className="text-gray-400 text-sm" />
                <span className="text-sm font-medium text-gray-700">
                  فیلتر بر اساس دسته‌بندی:
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    selectedCategoryId === ""
                      ? "bg-blue-600 text-white shadow-sm"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                  onClick={() => setSelectedCategoryId("")}
                >
                  همه محصولات
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                      selectedCategoryId === cat.id
                        ? "bg-blue-600 text-white shadow-sm"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                    onClick={() => setSelectedCategoryId(cat.id)}
                  >
                    {cat.title}
                  </button>
                ))}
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
                  placeholder="جستجو بر اساس عنوان، شناسه یا ویژگی‌ها..."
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
                    {filteredProducts.length} محصول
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
                      <SortableHeader field="title">عنوان محصول</SortableHeader>
                    </TableCell>
                    <TableCell
                      isHeader
                      className="px-6 py-4 text-center font-semibold text-gray-700"
                    >
                      <div className="flex items-center justify-center gap-2">
                        <FaTag className="text-gray-400 text-sm" />
                        امتیاز
                      </div>
                    </TableCell>
                    <TableCell
                      isHeader
                      className="px-6 py-4 text-center font-semibold text-gray-700"
                    >
                      <div className="flex items-center justify-center gap-2">
                        <FaLayerGroup className="text-gray-400 text-sm" />
                        قیمت
                      </div>
                    </TableCell>
                    <TableCell
                      isHeader
                      className="px-6 py-4 text-center font-semibold text-gray-700"
                    >
                      موجودی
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
                  {filteredProducts.length === 0 ? (
                    <TableRow>
                      <TableCell className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center gap-3 text-gray-500">
                          <FaBox className="text-3xl opacity-50" />
                          <span className="text-lg">محصولی یافت نشد</span>
                          {(searchTerm || selectedCategoryId) && (
                            <button
                              onClick={() => {
                                setSearchTerm("");
                                setSelectedCategoryId("");
                              }}
                              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                            >
                              پاک کردن فیلترها
                            </button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredProducts.map((product) => (
                      <TableRow
                        key={product.id}
                        className="hover:bg-gray-50/50 transition-colors duration-150 border-b border-gray-100"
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
                                src={product.imageUrl}
                                alt={product.title || "محصول"}
                                className="rounded-lg object-cover border-2 border-white shadow-sm w-12 h-12"
                              />
                            ) : product.videoUrl ? (
                              <video
                                width={50}
                                height={50}
                                src={product.videoUrl}
                                className="rounded-lg object-cover border-2 border-white shadow-sm w-12 h-12"
                                muted
                                loop
                                autoPlay
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center border-2 border-white shadow-sm"></div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-right">
                          <div className="font-medium text-gray-900">
                            {product.title}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            {product.category?.title || "بدون دسته‌بندی"}
                          </div>
                          <div className="text-xs text-gray-400 mt-1">
                            {product.variants.length} نوع
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-center">
                          <div className="flex justify-center">
                            <AverageRating productId={product.id} />
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-center">
                          <div className="font-semibold text-blue-700 text-sm">
                            {getPriceRange(product.variants)}
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-center">
                          <div className="text-gray-700 text-sm font-medium">
                            {getTotalStock(product.variants).toLocaleString(
                              "fa-IR"
                            )}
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
                        <TableCell className="px-6 py-4 text-center">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              product.status === "published"
                                ? "bg-green-100 text-green-800"
                                : product.status === "draft"
                                ? "bg-yellow-100 text-yellow-800"
                                : product.status === "scheduled"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {product.status === "published"
                              ? "منتشر شده"
                              : product.status === "draft"
                              ? "پیش‌نویس"
                              : product.status === "scheduled"
                              ? "زمان‌بندی شده"
                              : "نامشخص"}
                          </span>
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => openManagementModal(product)}
                              className="flex items-center gap-1.5 text-gray-600 hover:text-gray-700 p-2 rounded-lg hover:bg-purple-50 transition-all duration-200"
                              title="مدیریت موجودی"
                            >
                              <FaCog className="text-sm" />
                            </button>
                            <button
                              onClick={() =>
                                window.open(
                                  `${process.env.NEXT_PUBLIC_WEBOFEN}/products/${product.slug}`,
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
                                window.open(`/products/edit/${product.id}`)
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
        message="آیا از حذف این محصول اطمینان دارید؟ این عمل غیرقابل بازگشت است."
        onConfirm={deleteProduct}
        onCancel={() => {
          setIsModalOpen(false);
          setDeleteId(null);
        }}
      />

      {/* Bulk Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isBulkDeleteModalOpen}
        message={`آیا از حذف ${selectedIds.size} محصول انتخاب شده اطمینان دارید؟ این عمل غیرقابل بازگشت است.`}
        onConfirm={deleteSelectedProducts}
        onCancel={() => setIsBulkDeleteModalOpen(false)}
      />

      {/* Product Management Modal */}
      <ProductManagementModal
        isOpen={managementModalOpen}
        onClose={closeManagementModal}
        product={selectedProduct}
        editedVariants={editedVariants}
        onDecreaseStock={handleDecreaseStock}
        saving={saving}
      />
    </AdminLayout>
  );
}
