// pages/products/index.tsx
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '@/layout/AdminLayout';
import { FaPlus, FaEdit, FaTrash, FaEye } from 'react-icons/fa';
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import ConfirmModal from '@/components/ui/ConfirmModal';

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
};

export default function ProductsTable() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [editedVariants, setEditedVariants] = useState<
    Record<string, { price: number; stock: number; deltaStock?: number; newPrice?: number }>
  >({});
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const router = useRouter();

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  async function fetchProducts() {
    try {
      setLoading(true);
      const res = await fetch('/api/product-test/products');
      const data = await res.json();
      const fetchedProducts: Product[] = data.products ?? [];

      const initialVariants: Record<string, { price: number; stock: number }> = {};
      fetchedProducts.forEach((p) => {
        p.variants.forEach((v) => {
          // Get latest price by createdAt
          const latestPriceRecord = v.prices
            ?.filter((pr) => pr.priceType === 'regular')
            .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())[0];
          const regularPrice = latestPriceRecord?.amount ?? 0;

          const latestStock = v.stockTransactions
            ?.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]?.quantity ?? 0;

          initialVariants[v.id] = {
            price: regularPrice,
            stock: latestStock,
          };

          v.stock = latestStock; // for rendering
        });
      });

      setProducts(fetchedProducts);
      setEditedVariants(initialVariants);
    } catch (err) {
      setError('خطا در دریافت محصولات');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }


  async function fetchCategories() {
    try {
      const res = await fetch('/api/product-test/categories');
      const data = await res.json();
      setCategories(data.categories ?? []);
    } catch (err) {
      console.error('خطا در دریافت دسته‌بندی‌ها', err);
    }
  }

  function normalizeImageUrl(url?: string) {
    if (!url) return '/noimage.jpg';
    const cleaned = url.replace(/^\/+/, '');
    return cleaned.startsWith('uploads/') ? `/${cleaned}` : `/uploads/${cleaned}`;
  }

  function getPriceRange(variants: Variant[]) {
    if (!variants.length) return '-';
    const prices = variants.map((v) => {
      const latestPriceRecord = v.prices
        ?.filter((pr) => pr.priceType === 'regular')
        .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())[0];
      return latestPriceRecord?.amount ?? 0;
    });
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return min === max ? `${min.toLocaleString()} تومان` : `${min.toLocaleString()} - ${max.toLocaleString()} تومان`;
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

  async function deleteProduct() {
    if (!deleteId) return;
    try {
      await fetch(`/api/product-test/products?id=${deleteId}`, { method: 'DELETE' });
      await fetchProducts();
      setSelectedIds((prev) => {
        const copy = new Set(prev);
        copy.delete(deleteId);
        return copy;
      });
    } catch (err) {
      alert('❌ حذف محصول انجام نشد');
      console.error(err);
    } finally {
      setDeleteId(null);
      setIsModalOpen(false);
    }
  }

  async function deleteSelectedProducts() {
    try {
      await fetch('/api/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });
      await fetchProducts();
      setSelectedIds(new Set());
    } catch (err) {
      alert('❌ حذف گروهی ناموفق بود');
      console.error(err);
    } finally {
      setIsBulkDeleteModalOpen(false);
    }
  }

  async function saveVariant(variantId: string) {
    const edited = editedVariants[variantId];
    if (!edited) return;

    setSaving(true);
    try {
      const res = await fetch('/api/product-test/update-variant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          variantId,
          price: typeof edited.newPrice === 'number' && edited.newPrice > 0 ? edited.newPrice : edited.price,
          stock: edited.stock,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'خطا در ذخیره‌سازی');

      alert('✔️ ذخیره شد');

      setEditedVariants((prev) => ({
        ...prev,
        [variantId]: {
          price: edited.newPrice ?? edited.price,
          stock: edited.stock,
          newPrice: undefined,
          deltaStock: undefined,
        },
      }));

      await fetchProducts();
    } catch (e) {
      alert('❌ خطا در ذخیره‌سازی');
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
          <div className='w-full'>
            <button
              className="block px-4 py-2 rounded  text-sm text-blue-700  hover:bg-gray-200"
              onClick={() => setSelectedCategoryId('')}
            >
              ⬅️ نمایش همه محصولات
            </button>
          </div>
        )}
        {categories.map((cat) => (
          <button
            key={cat.id}
            className={`px-4 py-2 rounded border text-sm transition ${selectedCategoryId === cat.id
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            onClick={() =>
              setSelectedCategoryId(selectedCategoryId === cat.id ? '' : cat.id)
            }
          >
            {cat.title}
          </button>
        ))}
      </div>



      <div className="mb-8 flex justify-between items-center flex-wrap gap-3">
        <h1 className="text-3xl font-bold text-gray-900">لیست محصولات</h1>
        <div className="flex items-center gap-3">
          {selectedIds.size > 0 && (
            <button
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className="bg-red-600 text-white px-5 py-2 rounded shadow hover:bg-red-700 flex gap-2 items-center"
            >
              <FaTrash /> حذف انتخابی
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
            onClick={() => router.push('/products/add')}
            className="bg-blue-600 text-white px-5 py-2 rounded shadow hover:bg-blue-700 flex gap-2 items-center"
          >
            <FaPlus /> افزودن محصول
          </button>

        </div>
      </div>

      <div className="overflow-x-auto rounded border bg-white shadow min-w-[1102px]">
        <Table>
          <TableHeader className="bg-gray-100 text-sm text-gray-600 uppercase tracking-wider">
            <TableRow>
              <TableCell className="text-center py-3">
                <input
                  type="checkbox"
                  checked={selectedIds.size === products.length && products.length > 0}
                  onChange={toggleSelectAll}
                  className="w-4 h-4 accent-blue-600"
                />
              </TableCell>
              <TableCell className="text-center py-3">عنوان / ترکیب</TableCell>
              <TableCell className="text-center py-3">قیمت</TableCell>
              <TableCell className="text-center py-3">موجودی</TableCell>
              <TableCell className="text-center py-3">تاریخ</TableCell>
              <TableCell className="text-center py-3">عملیات</TableCell>
            </TableRow>
          </TableHeader>

          <TableBody>
            {products
              .filter((p) => !selectedCategoryId || p.category?.id === selectedCategoryId)
              .filter((p) => {
                const term = searchTerm.trim().toLowerCase();
                if (!term) return true;

                if (p.title.toLowerCase().includes(term)) return true;

                for (const variant of p.variants) {
                  for (const attrVal of variant.attributeValues) {
                    if (
                      attrVal.value.toLowerCase().includes(term) ||
                      attrVal.attribute.name.toLowerCase().includes(term)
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
                    const edited = editedVariants[variant.id] || { price: 0, stock: 0 };
                    return (
                      <TableRow key={variant.id} className="hover:bg-gray-50 transition border-y">
                        <TableCell className="text-center py-4">-</TableCell>
                        <TableCell className="text-center text-sm font-semibold text-gray-800">
                          <div>{product.title}</div>
                          <div className="text-xs text-gray-500 mt-1">
                            {variant.attributeValues
                              .map((v) => `${v.attribute.name}: ${v.value}`)
                              .join(' / ')}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <p className="text-sm mb-1">قیمت فعلی: {edited.price.toLocaleString()} تومان</p>
                          <input
                            type="number"
                            min="0"
                            className="w-28 border border-gray-300 rounded px-2 py-1 text-center text-sm"
                            placeholder="قیمت جدید"
                            value={edited.newPrice ?? ''}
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
                        <TableCell className="text-center p-2">
                          <p className="text-sm mb-1">موجودی فعلی: {edited.stock}</p>
                          <div className="flex gap-2 justify-center">
                            <input
                              type="number"
                              min="1"
                              className="w-20 border border-gray-300 rounded px-2 py-1 text-center text-sm"
                              placeholder="مثلاً 5"
                              value={edited.deltaStock ?? ''}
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

                            <button
                              onClick={async () => {
                                const delta = edited.deltaStock ?? 0;
                                if (delta <= 0) return; // safety check
                                const newStock = edited.stock + delta;
                                setSaving(true);
                                try {
                                  const res = await fetch('/api/product-test/update-variant', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                      variantId: variant.id,
                                      price: typeof edited.newPrice === 'number' && edited.newPrice > 0 ? edited.newPrice : edited.price,
                                      stock: edited.stock + delta,
                                    }),
                                  });
                                  const data = await res.json();
                                  if (!res.ok) throw new Error(data.error ?? 'خطا در ذخیره‌سازی');

                                  alert('✔️ موجودی به‌روزرسانی شد');

                                  setEditedVariants((prev) => ({
                                    ...prev,
                                    [variant.id]: {
                                      price: edited.newPrice ?? edited.price,
                                      stock: edited.stock + delta,
                                      newPrice: undefined,
                                      deltaStock: undefined,
                                    },
                                  }));


                                } catch (e) {
                                  alert('❌ خطا در ذخیره‌سازی');
                                  console.error(e);
                                } finally {
                                  setSaving(false);
                                }
                              }}
                              className="bg-blue-500 text-white px-2 py-1 rounded text-sm hover:bg-blue-600 transition disabled:opacity-50"
                              disabled={saving || !edited.deltaStock}
                            >
                              افزودن
                            </button>
                          </div>
                        </TableCell>

                        <TableCell className="text-center text-sm text-gray-600">
                          {product.createdAt
                            ? new Date(product.createdAt).toLocaleDateString('fa-IR')
                            : '-'}
                        </TableCell>
                        <TableCell className="text-center">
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
                    <TableRow key={product.id} className="hover:bg-gray-50 transition">
                      <TableCell className="text-center py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(product.id)}
                          onChange={() => toggleSelectProduct(product.id)}
                          className="w-4 h-4 accent-blue-600"
                        />
                      </TableCell>

                      <TableCell className="text-center py-3 font-medium text-gray-800">
                        {product.title}
                      </TableCell>

                      <TableCell className="text-center py-3 text-blue-700 font-semibold">
                        {getPriceRange(product.variants)}
                      </TableCell>

                      <TableCell className="text-center py-3 text-gray-700">
                        {getTotalStock(product.variants).toLocaleString()}
                      </TableCell>

                      <TableCell className="text-center py-3 text-sm text-gray-500">
                        {product.createdAt
                          ? new Date(product.createdAt).toLocaleDateString('fa-IR')
                          : '-'}
                      </TableCell>

                      <TableCell className="text-center py-3">
                        <div className="flex justify-center gap-2 text-sm font-medium">
                          <button
                            className="flex items-center gap-1 text-green-600 hover:text-green-700 transition"
                            onClick={() => router.push(`/products/view/${product.id}`)}
                          >
                            <FaEye size={14} /> نمایش
                          </button>
                          <button
                            className="flex items-center gap-1 text-blue-600 hover:text-blue-700 transition"
                            onClick={() => router.push(`/products/edit/${product.id}`)}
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
