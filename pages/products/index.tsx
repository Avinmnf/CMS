import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminLayout from "@/layout/AdminLayout";
import AverageRating from "@/components/rating/AverageRating";
import { FaPlus, FaEdit, FaTrash, FaEye } from "react-icons/fa";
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
  quantity: number;
  type: string;
  date: string;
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
  galleryUrls?: string[];
  createdAt?: string;
  category: Category;
  variants: Variant[];
  status?: "published" | "draft" | "scheduled"; // اضافه شد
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
    Record<
      string,
      { price: number; stock: number; deltaStock?: number; newPrice?: number }
    >
  >({});
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const router = useRouter();

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  async function fetchProducts() {
    try {
      setLoading(true);
      const res = await fetch("/api/product-test/products");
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
      console.error("خطا در دریافت دسته‌بندی‌ها", err);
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

    // مرتب‌سازی صعودی (از کم به زیاد)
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
    if (selectedIds.size === products.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(products.map((p) => p.id)));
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
      alert("❌ حذف گروهی ناموفق بود");
      console.error(err);
    } finally {
      setIsBulkDeleteModalOpen(false);
    }
  }

  async function saveVariant(variantId: string) {
    const edited = editedVariants[variantId];
    if (!edited) return;

    const { price, deltaStock = 0, newPrice } = edited;

    const updatedPrice =
      typeof newPrice === "number" && newPrice > 0 ? newPrice : price;

    if (deltaStock === 0 && updatedPrice === price) {
      alert("تغییری اعمال نشده است.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/product-test/update-variant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId,
          price: updatedPrice,
          deltaStock,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "خطا در ذخیره‌سازی");

      alert("✔️ اطلاعات با موفقیت ذخیره شد");

      // Update local state: add deltaStock to current stock
      setEditedVariants((prev) => ({
        ...prev,
        [variantId]: {
          price: updatedPrice,
          stock: (prev[variantId]?.stock ?? 0) + deltaStock,
          newPrice: undefined,
          deltaStock: 0,
        },
      }));

      await fetchProducts();
    } catch (e) {
      alert("❌ خطا در ذخیره‌سازی");
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="py-20 text-center text-xl text-gray-700 font-semibold">
          در حال بارگذاری محصولات...
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-wrap gap-3">
        {selectedCategoryId && (
          <div className="w-full">
            <button
              className="block px-4 py-2 rounded  text-sm text-blue-700  hover:bg-gray-200"
              onClick={() => setSelectedCategoryId("")}
            >
              ⬅️ نمایش همه محصولات
            </button>
          </div>
        )}
        {categories.map((cat) => (
          <button
            key={cat.id}
            className={`px-4 py-2 rounded border text-sm transition ${
              selectedCategoryId === cat.id
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
            }`}
            onClick={() =>
              setSelectedCategoryId(selectedCategoryId === cat.id ? "" : cat.id)
            }
          >
            {cat.title}
          </button>
        ))}
      </div>

      <div className="mb-8 flex justify-between items-center flex-wrap gap-3">
        <h1 className="text-3xl font-bold text-gray-900">لیست محصولات</h1>
        <div className="flex items-center gap-3">
          {/* دکمه حذف گروهی */}
          {selectedIds.size > 0 && (
            <button
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className="flex items-center gap-2 bg-red-600 text-white px-5 py-2 rounded-lg shadow-md hover:bg-red-700 transition duration-300"
              title="حذف دسته‌بندی‌های انتخاب شده"
            >
              <FaTrash /> حذف انتخابی ({selectedIds.size})
            </button>
          )}
          <input
            type="text"
            placeholder="جستجوی محصول..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm max-w-xs"
          />
          <button
            onClick={() => router.push("/products/add")}
            className="bg-blue-600 text-white px-5 py-2 rounded shadow hover:bg-blue-700 flex gap-2 items-center"
          >
            <FaPlus /> افزودن محصول
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded border bg-white shadow min-w-[1102px]">
        <Table>
          <TableHeader className="bg-gray-100 text-sm text-gray-600 uppercase tracking-wider border-b border-gray-300">
            <TableRow>
              <TableCell className="text-center py-3 border-r border-gray-300">
                <input
                  type="checkbox"
                  checked={
                    selectedIds.size === products.length && products.length > 0
                  }
                  onChange={toggleSelectAll}
                  className="w-4 h-4 accent-blue-600"
                />
              </TableCell>
              <TableCell className="text-center py-3 border-x border-gray-300 ">
                تصویر
              </TableCell>
              <TableCell className="text-center py-3 border-r border-gray-300">
                عنوان / ترکیب
              </TableCell>
              <TableCell className="text-center py-3 border-r border-gray-300">
                امتیاز
              </TableCell>
              <TableCell className="text-center py-3 border-r border-gray-300">
                قیمت
              </TableCell>

              <TableCell className="text-center py-3 border-r border-gray-300">
                موجودی
              </TableCell>
              <TableCell className="text-center py-3 border-r border-gray-300">
                تاریخ
              </TableCell>
              <TableCell className="text-center py-3 border-r border-gray-300 ">
                عملیات
              </TableCell>
              <TableCell className="text-center py-3 border-r border-gray-300 ">
                وضعیت
              </TableCell>
            </TableRow>
          </TableHeader>

          <TableBody>
            {products
              .filter(
                (p) =>
                  !selectedCategoryId || p.category?.id === selectedCategoryId
              )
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
              .flatMap((product) =>
                selectedCategoryId
                  ? product.variants.map((variant) => {
                      const edited = editedVariants[variant.id] || {
                        price: 0,
                        stock: 0,
                      };
                      return (
                        <TableRow
                          key={variant.id}
                          className="hover:bg-gray-50 transition border-b border-gray-300"
                        >
                          <TableCell className="text-center py-4 border-r border-gray-300">
                            -
                          </TableCell>
                          <TableCell className="text-center text-sm font-semibold text-gray-800 border-r border-gray-300">
                            <div>{product.title}</div>
                            <div className="text-xs text-gray-500 mt-1">
                              {variant.attributeValues
                                .map((v) => `${v.attribute.name}: ${v.value}`)
                                .join(" / ")}
                            </div>
                          </TableCell>
                          <TableCell className="text-center border-r border-gray-300">
                            <p className="text-sm mb-1">
                              قیمت فعلی: {edited.price.toLocaleString("fa-IR")}{" "}
                              تومان
                            </p>
                            <input
                              type="number"
                              min="0"
                              className="w-28 border border-gray-300 rounded px-2 py-1 text-center text-sm"
                              placeholder="قیمت جدید"
                              value={edited.newPrice ?? ""}
                              onChange={(e) => {
                                const value = Number(e.target.value);
                                if (value >= 0) {
                                  setEditedVariants((prev) => ({
                                    ...prev,
                                    [variant.id]: {
                                      ...prev[variant.id],
                                      newPrice: value,
                                    },
                                  }));
                                }
                              }}
                              disabled={saving}
                            />
                          </TableCell>
                          <TableCell className="text-center p-2 border-r border-gray-300">
                            <p className="text-sm mb-1">
                              موجودی فعلی:{" "}
                              {edited.stock.toLocaleString("fa-IR")}
                            </p>
                            <input
                              type="number"
                              min="1"
                              className="w-28 border border-gray-300 rounded px-2 py-1 text-center text-sm"
                              placeholder="مثلاً 5"
                              value={edited.deltaStock ?? ""}
                              onChange={(e) => {
                                const value = Number(e.target.value);
                                if (value >= 0) {
                                  setEditedVariants((prev) => ({
                                    ...prev,
                                    [variant.id]: {
                                      ...prev[variant.id],
                                      deltaStock: value,
                                    },
                                  }));
                                }
                              }}
                              disabled={saving}
                            />
                          </TableCell>
                          <TableCell className="text-center text-sm text-gray-600 border-r border-gray-300">
                            {product.createdAt
                              ? new Date(product.createdAt).toLocaleDateString(
                                  "fa-IR"
                                )
                              : "-"}
                          </TableCell>
                          <TableCell className="text-center border-r border-gray-300">
                            <button
                              onClick={() => saveVariant(variant.id)}
                              disabled={saving}
                              className="bg-green-500 text-white text-sm px-3 py-1 rounded hover:bg-green-600 transition disabled:opacity-50"
                            >
                              ذخیره
                            </button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  : [
                      <TableRow
                        key={product.id}
                        className="hover:bg-gray-50 transition border-b border-gray-300"
                      >
                        <TableCell className="text-center py-3 border-r border-gray-300">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(product.id)}
                            onChange={() => toggleSelectProduct(product.id)}
                            className="w-4 h-4 accent-blue-600"
                          />
                        </TableCell>
                        <TableCell className="text-center px-6 py-4 align-middle border-x border-gray-300">
                          {/* تصویر */}
                          {product.imageUrl ? (
                            <Image
                              src={normalizeImageUrl(
                                product.imageUrl ?? undefined
                              )}
                              alt={product.title}
                              width={260}
                              height={280}
                              className="w-10 h-10 object-cover rounded-md shadow-sm mx-auto"
                              onError={(e) => {
                                e.currentTarget.src = "/noimage.jpg";
                              }}
                            />
                          ) : (
                            <div className="w-10 h-10 bg-gray-200 rounded-md inline-block shadow-inner" />
                          )}
                        </TableCell>
                        <TableCell className="text-center py-3 font-medium text-gray-800 border-r border-gray-300">
                          {product.title}
                        </TableCell>
                        <TableCell className=" py-3 font-medium text-gray-800 border-r border-gray-300">
                          <div className="flex justify-center text-center">
                            <AverageRating productId={product?.id} />
                          </div>
                        </TableCell>

                        <TableCell className="text-center py-3 text-blue-700 font-semibold border-r border-gray-300">
                          {getPriceRange(product.variants).toLocaleString()}
                        </TableCell>

                        <TableCell className="text-center py-3 text-gray-700 border-r border-gray-300">
                          {getTotalStock(product.variants).toLocaleString(
                            "fa-IR"
                          )}
                        </TableCell>

                        <TableCell className="text-center py-3 text-sm text-gray-500 border-r border-gray-300">
                          {product.createdAt
                            ? new Date(product.createdAt).toLocaleDateString(
                                "fa-IR"
                              )
                            : "-"}
                        </TableCell>

                        <TableCell className="text-center py-3 border-r border-gray-300">
                          <div className="flex justify-center gap-2 text-sm font-medium">
                            <button
                              className="flex items-center gap-1 text-green-600 hover:text-green-700 transition"
                              onClick={() => {
                                router.push(
                                  `/page-view?id=${
                                    product.id
                                  }&title=${encodeURIComponent(
                                    product.title
                                  )}&type=product`
                                );
                              }}
                            >
                              <FaEye size={14} /> نمایش
                            </button>
                            <button
                              className="flex items-center gap-1 text-blue-600 hover:text-blue-700 transition"
                              onClick={() =>
                                router.push(`/products/edit/${product.id}`)
                              }
                            >
                              <FaEdit size={14} /> ویرایش
                            </button>
                            <button
                              className="flex items-center gap-1 text-red-600 hover:text-red-700 transition"
                              onClick={() => {
                                setDeleteId(product.id);
                                setIsModalOpen(true);
                              }}
                            >
                              <FaTrash size={14} /> حذف
                            </button>
                          </div>
                        </TableCell>

                        {/* ✅ وضعیت */}
                        <TableCell
                          className={`text-sm text-center ${
                            product.status === "published"
                              ? "bg-green-50 text-green-950"
                              : product.status === "draft"
                              ? "bg-orange-100 text-yellow-800"
                              : product.status === "scheduled"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          <span>
                            {product.status === "published"
                              ? "منتشر شده"
                              : product.status === "draft"
                              ? "پیش ‌نویس"
                              : product.status === "scheduled"
                              ? "زمان ‌بندی شده"
                              : "نامشخص"}
                          </span>
                        </TableCell>
                      </TableRow>,
                    ]
              )}
          </TableBody>
        </Table>
      </div>

      <ConfirmModal
        isOpen={isModalOpen}
        message="آیا مطمئن هستید که می‌خواهید این محصول را حذف کنید؟"
        onConfirm={deleteProduct}
        onCancel={() => setIsModalOpen(false)}
      />

      <ConfirmModal
        isOpen={isBulkDeleteModalOpen}
        message={`آیا مطمئن هستید که می‌خواهید ${selectedIds.size} محصول را حذف کنید؟`}
        onConfirm={deleteSelectedProducts}
        onCancel={() => setIsBulkDeleteModalOpen(false)}
      />
    </AdminLayout>
  );
}
