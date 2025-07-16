import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '@/layout/AdminLayout';
import { FaPlus, FaTrash,FaEye, FaEdit } from 'react-icons/fa';
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import ConfirmModal from '@/components/ui/ConfirmModal';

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
    createdAt?: string; // ✅ اضافه کن
};

export default function ProductsTable() {
  const [products, setProducts] = useState<ProductCategory[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<ProductCategory[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();

  const fetchProducts = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('http://localhost:3000/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `
          query {
            productCategories {
              id
              title
              slug
              description
              imageUrl
              galleryUrls
            }
          }
        `,
        }),
      });

      const result = await res.json();
      if (result.errors) {
        setError('خطا در دریافت دسته‌بندی‌ها');
        setProducts([]);
        setFilteredProducts([]);
      } else if (!result.data || !result.data.productCategories) {
        setError('دسته‌بندی‌ای یافت نشد');
        setProducts([]);
        setFilteredProducts([]);
      } else {
        setProducts(result.data.productCategories); // ✅ correct data key
        setFilteredProducts(result.data.productCategories); // Initialize filtered products
      }
    } catch (err) {
      setError('خطا در ارتباط با سرور');
      setProducts([]);
      setFilteredProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    const filtered = products.filter((product) =>
      product.title.toLowerCase().includes(query.toLowerCase())
    );
    setFilteredProducts(filtered);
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

  useEffect(() => {
    fetchProducts();
  }, []);

  const getPriceRange = (variants: Variant[]) => {
    if (!variants || variants.length === 0) return '-';
    const prices = variants.map(v => v.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return min === max
      ? `${min.toLocaleString()} تومان`
      : `${min.toLocaleString()} - ${max.toLocaleString()} تومان`;
  };

  const getTotalStock = (variants: Variant[]) => {
    if (!variants || variants.length === 0) return 0;
    return variants.reduce((acc, v) => acc + (v.stock || 0), 0);
  };

  const deleteProduct = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch('http://localhost:3000/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `
            mutation DeleteProductCategory($id: ID!) {
              deleteProductCategory(where: { id: $id }) {
                id
              }
            }
          `,
          variables: { id: deleteId },
        }),
      });

      const result = await res.json();
      if (result.errors) {
        throw new Error(result.errors[0].message);
      }
      fetchProducts();
    } catch (err) {
      alert('❌ حذف محصول انجام نشد');
      console.error(err);
    } finally {
      setIsModalOpen(false);
      setDeleteId(null);
    }
  };

  const deleteSelectedProducts = async () => {
    try {
      // Here you can iterate over selectedIds and call the delete API for each
      for (const id of selectedIds) {
        await fetch('http://localhost:3000/api/graphql', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `
              mutation DeleteProductCategory($id: ID!) {
                deleteProductCategory(where: { id: $id }) {
                  id
                }
              }
            `,
            variables: { id },
          }),
        });
      }
      fetchProducts();
      setSelectedIds(new Set());
      setIsBulkDeleteModalOpen(false);
    } catch (err) {
      alert('❌ حذف دسته‌ها انجام نشد');
      console.error(err);
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(new Set(filteredProducts.map((product) => product.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectRow = (id: string) => {
    const updatedSelectedIds = new Set(selectedIds);
    if (updatedSelectedIds.has(id)) {
      updatedSelectedIds.delete(id);
    } else {
      updatedSelectedIds.add(id);
    }
    setSelectedIds(updatedSelectedIds);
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
      <div className="mb-8 flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">دسته بندی محصولات</h1>
        <div className="flex gap-4 items-center">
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
          {/* جعبه جستجو بدون آیکون */}
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-700"
            placeholder="جستجوی محصول"
          />

          {/* دکمه افزودن */}
          <button
            onClick={() => router.push('product-category/add')}
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-lg shadow-md hover:bg-blue-700 transition duration-300"
            title="افزودن محصول جدید"
          >
            <FaPlus /> افزودن دسته بندی
          </button>

       
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border min-w-[1102px] border-gray-300 bg-white shadow-sm">
        <Table>
          <TableHeader className="bg-gray-100 text-sm text-gray-600 uppercase tracking-wider border-b border-gray-300">
            <TableRow className="hover:bg-gray-50 transition border-b border-gray-300">
              <TableCell className="text-center py-3 border-r border-gray-300">
                <input
                  type="checkbox"
                  checked={selectedIds.size === filteredProducts.length}
                  onChange={handleSelectAll}
                />
              </TableCell>
              <TableCell isHeader className="text-center py-3 border-r border-gray-300">
                تصویر
              </TableCell>
              <TableCell isHeader className="text-center py-3 border-r border-gray-300">
                عنوان
              </TableCell>
              <TableCell isHeader className="text-center py-3 border-r border-gray-300">
                تاریخ
              </TableCell>
              <TableCell isHeader className="text-center py-3 border-r border-gray-300">
                عملیات
              </TableCell>
            </TableRow>
          </TableHeader>

          <TableBody>
            {filteredProducts.length === 0 ? (
              <TableRow>
                <TableCell className="text-center py-6 text-gray-500 text-lg border-b border-gray-300">
                  محصولی یافت نشد
                </TableCell>
              </TableRow>
            ) : (
              filteredProducts.map((product) => (
                <TableRow
                  key={product.id}
                  className="hover:bg-gray-100 transition-colors duration-200 cursor-pointer border-b border-gray-300"
                >
                  <TableCell className="text-center px-6 py-4 align-middle border-l border-gray-300">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(product.id)}
                      onChange={() => handleSelectRow(product.id)}
                    />
                  </TableCell>
                  <TableCell className="text-center px-6 py-4 align-middle border-l border-gray-300">
                    {product.imageUrl ? (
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
                    ) : (
                      <div className="w-10 h-10 bg-gray-200 rounded-md inline-block shadow-inner" />
                    )}
                  </TableCell>
                  <TableCell className="text-center px-6 py-4 font-semibold text-gray-900 align-middle border-l border-gray-300">
                    {product.title}
                  </TableCell>
                  <TableCell className="text-center px-6 py-4 font-medium text-gray-700 align-middle border-l border-gray-300">
                    {new Date().toLocaleDateString('fa-IR')}
                  </TableCell>
                  <TableCell className="text-center py-3 border-r border-gray-300">
                    <div className="flex justify-center gap-2 text-sm font-medium">
                      <button
                        onClick={() => router.push(`/product-category/view/${product.slug}`)}
                        title="مشاهده"
                        className=" flex items-center gap-1 text-green-600 hover:text-green-700 transition"
                      >
                        <FaEye size={18} />مشاهده
                      </button>
                      <button
                        onClick={() => router.push(`/product-category/edit/${product.id}`)}
                        title="ویرایش"
                        className=" flex items-center gap-1 text-blue-600 hover:text-blue-700 transition"
                      >
                        <FaEdit size={18} />ویرایش
                      </button>
                      <button
                        onClick={() => {
                          setDeleteId(product.id);
                          setIsModalOpen(true);
                        }}
                        title="حذف"
                        className=" flex items-center gap-1 text-red-600 hover:text-red-700 transition"
                      >
                        <FaTrash size={18} />حذف
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <ConfirmModal
        isOpen={isModalOpen}
        message="آیا مطمئن هستید که می‌ خواهید این محصول را حذف کنید؟"
        onConfirm={deleteProduct}
        onCancel={() => {
          setIsModalOpen(false);
          setDeleteId(null);
        }}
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
