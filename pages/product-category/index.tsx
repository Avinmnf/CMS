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
};

export default function ProductsTable() {
  const [products, setProducts] = useState<ProductCategory[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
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
      } else if (!result.data || !result.data.productCategories) {
        setError('دسته‌بندی‌ای یافت نشد');
        setProducts([]);
      } else {
        setProducts(result.data.productCategories); // ✅ correct data key
      }
    } catch (err) {
      setError('خطا در ارتباط با سرور');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };


  function normalizeImageUrl(url?: string) {
    if (!url) return '/noimage.jpg'; // fallback

    // If url is absolute (starts with http/https), return as is
    if (url.startsWith('http://') || url.startsWith('https://')) return url;

    // Remove any leading slashes to avoid double slash when concatenating
    const cleanedUrl = url.replace(/^\/+/, '');

    // If cleanedUrl already starts with 'uploads/', just add leading slash
    if (cleanedUrl.startsWith('uploads/')) {
      return `/${cleanedUrl}`;
    }

    // Otherwise prefix with /uploads/
    return `/uploads/${cleanedUrl}`;
  };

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
          variables: {
            id: deleteId,
          },
        }),
      });

      const result = await res.json();
      if (result.errors) {
        throw new Error(result.errors[0].message);
      }

      console.log('✅ دسته‌بندی با موفقیت حذف شد');
      fetchProducts();
    } catch (err) {
      alert('❌ حذف محصول انجام نشد');
      console.error(err);
    } finally {
      setIsModalOpen(false);
      setDeleteId(null);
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
      <div className="mb-8 flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">دسته بندی محصولات</h1>
        <button
          onClick={() => router.push('product-category/add')}
          className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-lg shadow-md hover:bg-blue-700 transition duration-300"
          title="افزودن محصول جدید"
        >
          <FaPlus /> افزودن دسته بندی
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border min-w-[1102px] border-gray-300 bg-white shadow-sm">
        <Table>
          <TableHeader className="bg-gray-50 border-b border-gray-300">
            <TableRow>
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

                  <TableCell className="text-center px-6 py-4 text-blue-700 font-medium align-middle border-l border-gray-300">
                    {getPriceRange(product.variants)}
                  </TableCell>

                  <TableCell className="text-center px-6 py-4 text-gray-700 font-medium align-middle border-l border-gray-300">
                    {getTotalStock(product.variants).toLocaleString()}
                  </TableCell>

                  <TableCell className="text-center px-6 py-4 flex justify-center gap-6 text-gray-600 align-middle">
                    <button
                      onClick={() => router.push(`/product-category/view/${product.slug}`)}
                      title="مشاهده"
                      className=" text-green-600 transition-colors duration-200"
                    >
                      <FaEye size={18} />
                    </button>
                    <button
                      onClick={() => router.push(`/product-category/edit/${product.id}`)}
                      title="ویرایش"
                      className=" text-blue-600 transition-colors duration-200"
                    >
                      <FaEdit size={18} />
                    </button>
                    <button
                      onClick={() => {
                        setDeleteId(product.id);
                        setIsModalOpen(true);
                      }}
                      title="حذف"
                      className=" text-red-600 transition-colors duration-200"
                    >
                      <FaTrash size={18} />
                    </button>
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
    </AdminLayout>
  );
}
