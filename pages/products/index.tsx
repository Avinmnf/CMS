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

type Variant = {
  id: string;
  attributeValues: AttributeValue[];
  price?: number;
  stock?: number;
};

type Product = {
  id: string;
  title: string;
  slug: string;
  variants: Variant[];
  galleryUrls?: string[];
  imageUrl?: string | null;
  createdAt?: string;
};

export default function ProductsTable() {
  const [products, setProducts] = useState<Product[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const router = useRouter();

  const fetchProducts = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/product-test/products', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      const result = await res.json();

      if (result.error) {
        setError('خطا در دریافت محصولات');
        setProducts([]);
      } else if (!result.products || result.products.length === 0) {
        setError('محصولی یافت نشد');
        setProducts([]);
      } else {
        setProducts(result.products);
      }
    } catch (err) {
      setError('خطا در ارتباط با سرور');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const getPriceRange = (variants: Variant[]) => {
    if (!variants || variants.length === 0) return '-';

    const prices = variants.map(v => v.price ?? 0);
    const min = Math.min(...prices);
    const max = Math.max(...prices);

    return min === max
      ? `${min.toLocaleString()} تومان`
      : `${min.toLocaleString()} - ${max.toLocaleString()} تومان`;
  };

  const getTotalStock = (variants: Variant[]) => {
    if (!variants || variants.length === 0) return 0;

    return variants.reduce((acc, v) => acc + (v.stock ?? 0), 0);
  };

  function normalizeImageUrl(url?: string) {
    if (!url) return '/noimage.jpg'; // fallback

    if (url.startsWith('http://') || url.startsWith('https://')) return url;

    const cleanedUrl = url.replace(/^\/+/, '');

    if (cleanedUrl.startsWith('uploads/')) {
      return `/${cleanedUrl}`;
    }

    return `/uploads/${cleanedUrl}`;
  }

  // Delete single product
  const deleteProduct = async () => {
    if (!deleteId) return;

    try {
      const res = await fetch(`/api/product-test/products?id=${encodeURIComponent(deleteId)}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });

      const result = await res.json();

      if (!res.ok || result.error) {
        throw new Error(result.error || 'خطا در حذف محصول');
      }

      alert('✅ محصول با موفقیت حذف شد');
      fetchProducts();
      setSelectedIds(prev => {
        const copy = new Set(prev);
        copy.delete(deleteId);
        return copy;
      });
    } catch (err) {
      alert('❌ حذف محصول انجام نشد');
      console.error(err);
    } finally {
      setIsModalOpen(false);
      setDeleteId(null);
    }
  };

  // Bulk delete selected products
  const deleteSelectedProducts = async () => {
    if (selectedIds.size === 0) return;

    try {
      const res = await fetch(`/api/bulk-delete`, {
        method: 'POST', // assuming your API accepts POST for bulk delete
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });

      const result = await res.json();

      if (!res.ok || result.error) {
        throw new Error(result.error || 'خطا در حذف محصولات');
      }

      alert('✅ محصولات با موفقیت حذف شدند');
      fetchProducts();
      setSelectedIds(new Set());
    } catch (err) {
      alert('❌ حذف محصولات انجام نشد');
      console.error(err);
    } finally {
      setIsBulkDeleteModalOpen(false);
    }
  };

  // Toggle select one product
  const toggleSelectProduct = (id: string) => {
    setSelectedIds(prev => {
      const copy = new Set(prev);
      if (copy.has(id)) {
        copy.delete(id);
      } else {
        copy.add(id);
      }
      return copy;
    });
  };

  // Toggle select all products
  const toggleSelectAll = () => {
    if (selectedIds.size === products.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(products.map(p => p.id)));
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center py-20 text-xl font-semibold text-gray-700">
          در حال بارگذاری محصولات...
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="text-red-600 text-center py-10 font-semibold">{error}</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="mb-8 flex justify-between items-center flex-wrap gap-3">
        <h1 className="text-3xl font-bold text-gray-900">لیست محصولات</h1>

        <div className="flex items-center gap-3">
          {selectedIds.size > 0 && (
            <button
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className="flex items-center gap-2 bg-red-600 text-white px-5 py-2 rounded-lg shadow-md hover:bg-red-700 transition duration-300"
              title={`حذف ${selectedIds.size} محصول انتخاب شده`}
            >
              <FaTrash /> حذف انتخاب شده‌ها
            </button>
          )}

          <button
            onClick={() => router.push('/products/add')}
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-lg shadow-md hover:bg-blue-700 transition duration-300"
            title="افزودن محصول جدید"
          >
            <FaPlus /> افزودن محصول جدید
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border min-w-[1102px] border-gray-300 bg-white shadow-sm">
        <Table>
          <TableHeader className="bg-gray-50 border-b border-gray-300">
            <TableRow>
              {/* Checkbox header */}
              <TableCell
                isHeader
                className="text-center px-3 py-3 font-semibold text-gray-700 border-r border-gray-300"
              >
                <input
                  type="checkbox"
                  checked={selectedIds.size === products.length && products.length > 0}
                  onChange={toggleSelectAll}
                  aria-label="انتخاب همه"
                />
              </TableCell>

              <TableCell
                isHeader
                className="text-center px-6 py-3 font-semibold text-gray-700 border-r border-gray-300"
              >
                تصویر
              </TableCell>
              <TableCell
                isHeader
                className="text-center px-6 py-3 font-semibold text-gray-700 border-r border-gray-300"
              >
                عنوان
              </TableCell>
              <TableCell
                isHeader
                className="text-center px-6 py-3 font-semibold text-gray-700 border-r border-gray-300"
              >
                قیمت
              </TableCell>
              <TableCell
                isHeader
                className="text-center px-6 py-3 font-semibold text-gray-700 border-r border-gray-300"
              >
                موجودی
              </TableCell>
              <TableCell
                isHeader
                className="text-center px-6 py-3 font-semibold text-gray-700 border-r border-gray-300"
              >
                تاریخ
              </TableCell>
              <TableCell
                isHeader
                className="text-center px-6 py-3 font-semibold text-gray-700 border-r border-gray-300"
              >
                عملیات
              </TableCell>
            </TableRow>
          </TableHeader>

          <TableBody>
            {products.length === 0 ? (
              <TableRow>
                <TableCell
                  className="text-center py-6 text-gray-500 text-lg border-b border-gray-300"
                >
                  محصولی یافت نشد
                </TableCell>
              </TableRow>
            ) : (
              products.map((product) => (
                <TableRow
                  key={product.id}
                  className="hover:bg-gray-100 transition-colors duration-200 cursor-pointer border-b border-gray-300"
                >
                  {/* Checkbox cell */}
                  <TableCell className="text-center px-3 py-4 font-semibold text-gray-900 align-middle border-l border-gray-300">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(product.id)}
                      onChange={() => toggleSelectProduct(product.id)}
                      onClick={e => e.stopPropagation()}
                      aria-label={`انتخاب محصول ${product.title}`}
                    />
                  </TableCell>

                  <TableCell className="text-center px-6 py-4 font-semibold text-gray-900 align-middle border-l border-gray-300">
                    <img
                      src={normalizeImageUrl(product.imageUrl ?? undefined)}
                      alt={product.title}
                      width={40}
                      height={40}
                      className="w-10 h-10 object-cover rounded-md shadow-sm mx-auto"
                      onError={(e) => {
                        e.currentTarget.src = '/noimage.jpg';
                      }}
                    />
                  </TableCell>

                  <TableCell className="text-center px-6 py-4 font-semibold text-gray-900 align-middle border-l border-gray-300">
                    {product.title}
                  </TableCell>

                  <TableCell className="text-center px-6 py-4 text-blue-700 font-medium align-middle border-l border-gray-300">
                    {getPriceRange(product.variants)}
                  </TableCell>

                  <TableCell className="text-center px-6 py-4 text-gray-700 font-medium align-middle border-l border-gray-300">
                    {getTotalStock(product.variants).toLocaleString()}
                  </TableCell>

                  <TableCell className="text-center px-6 py-4 text-gray-500 font-medium align-middle border-l border-gray-300">
                    {product.createdAt
                      ? new Date(product.createdAt).toLocaleDateString('fa-IR')
                      : '-'}
                  </TableCell>

                  <TableCell className="flex flex-wrap justify-between p-4 m-2 text-sm ">
                    <button
                      onClick={() => router.push(`/products/view/${product.id}`)}
                      title="نمایش"
                      className="flex items-center gap-1 text-green-600 hover:text-green-700"
                    >
                      <FaEye size={14} />
                      <span>نمایش</span>
                    </button>

                    <button
                      onClick={() => router.push(`/products/edit/${product.id}`)}
                      title="ویرایش"
                      className="flex items-center gap-1 text-blue-600 hover:text-blue-700"
                    >
                      <FaEdit size={14} />
                      <span>ویرایش</span>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteId(product.id);
                        setIsModalOpen(true);
                      }}
                      title="حذف"
                      className="flex items-center gap-1 text-red-600 hover:text-red-700"
                    >
                      <FaTrash size={14} />
                      <span>حذف</span>
                    </button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Confirm modal for single delete */}
      <ConfirmModal
        isOpen={isModalOpen}
        message="آیا مطمئن هستید که می ‌خواهید این محصول را حذف کنید؟"
        onConfirm={deleteProduct}
        onCancel={() => {
          setIsModalOpen(false);
          setDeleteId(null);
        }}
      />

      {/* Confirm modal for bulk delete */}
      <ConfirmModal
        isOpen={isBulkDeleteModalOpen}
        message={`آیا مطمئن هستید که می‌خواهید ${selectedIds.size} محصول انتخاب شده را حذف کنید؟`}
        onConfirm={deleteSelectedProducts}
        onCancel={() => setIsBulkDeleteModalOpen(false)}
      />
    </AdminLayout>
  );
}
