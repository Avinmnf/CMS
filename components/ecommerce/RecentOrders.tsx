import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Image from "next/image";
import { useEffect, useState } from "react";
import Link from "next/link";

type Variant = {
  id: string;
  prices?: { id: string; amount: number }[];
};

type Category = {
  id: string;
  title: string;
};

type Product = {
  id: string;
  title: string;
  variants: Variant[];
  imageUrl?: string;
  status?: "Delivered" | "Pending" | "Canceled";
  category?: Category;
};

export default function RecentOrders() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch("/api/product-test/getProducts");
        const data = await res.json();
        setProducts(data.products || []);
      } catch (error) {
        console.error("Error loading products", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

const getPriceRange = (variants: Variant[]) => {
  if (!variants || variants.length === 0) return "-";

  // گرفتن همه مقادیر قیمت از آرایه prices
  const prices = variants
    .flatMap(v => v.prices?.map(p => p.amount) || [])
    .filter((p): p is number => typeof p === "number");

  if (prices.length === 0) return "-";

  const min = Math.min(...prices);
  const max = Math.max(...prices);

  return min === max
    ? `${min.toLocaleString()} تومان`
    : `${min.toLocaleString()} - ${max.toLocaleString()} تومان`;
};
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pb-3 pt-4 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6">
      <div className="flex flex-col gap-2 mb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            محصولات اخیر ({products.length} محصول)
          </h3>
        </div>
    <div>
    <Link
      href="/products"
      className="inline-flex items-center rounded-md bg-blue-300 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-400"
    >
       همه محصولات
    </Link>
  </div>
      </div>

      {loading ? (
        <div className="text-center py-8 text-gray-500">در حال بارگذاری...</div>
      ) : (
        <div className="max-w-full overflow-x-auto">
          <Table className="min-w-full border border-gray-200 dark:border-gray-800">
            <TableHeader className="border-b border-gray-200 dark:border-gray-800">
              <TableRow className="divide-x divide-gray-200 dark:divide-gray-800">
                <TableCell
                  isHeader
                  className="py-3 text-center text-sm text-gray-500 border border-gray-200 dark:border-gray-800"
                >
                  محصول
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 text-center text-sm text-gray-500 border border-gray-200 dark:border-gray-800"
                >
                  دسته‌بندی
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 text-center text-sm text-gray-500 border border-gray-200 dark:border-gray-800"
                >
                  تنوع
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 text-center text-sm text-gray-500 border border-gray-200 dark:border-gray-800"
                >
                  قیمت
                </TableCell>
              </TableRow>
            </TableHeader>
      <TableBody className="divide-y divide-gray-200 dark:divide-gray-800">
            {products
          .slice()
          .reverse()
          .slice(0, 10)
          .map((product) => (
          <TableRow
            key={product.id}
            className="divide-x divide-gray-200 dark:divide-gray-800"
          >
            <TableCell className="py-3 border border-gray-200 dark:border-gray-800">
              <div className="flex items-center gap-3">
                <div className="h-[50px] w-[50px] overflow-hidden rounded-md">
                  <Image
                    width={320}
                    height={340}
                    src={product.imageUrl || ""}
                    alt={product.title}
                    className="object-cover h-[50px] w-[50px]"
                    onError={(e) => {
                      e.currentTarget.src = "";
                    }}
                  />
                </div>
                <div>
                  <p className="font-medium text-gray-800 text-sm dark:text-white/90">
                    {product.title}
                  </p>
                </div>
              </div>
            </TableCell>

          <TableCell className="py-3 text-gray-500 text-sm text-center dark:text-gray-400 border border-gray-200 dark:border-gray-800">
              {product.category?.title ?? "-"}
            </TableCell>

            <TableCell className="py-3 text-gray-500 text-sm text-center dark:text-gray-400 border border-gray-200 dark:border-gray-800">
              {product.variants.length} تنوع
            </TableCell>

            <TableCell className="py-3 text-gray-700 text-sm text-center dark:text-gray-300 border border-gray-200 dark:border-gray-800">
              {getPriceRange(product.variants)}
            </TableCell>
          </TableRow>
          ))}
        </TableBody>

          </Table>
        </div>
      )}
    </div>
  );
}
