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
  videoUrl?: string;
  status?: "Delivered" | "Pending" | "Canceled";
  category?: Category;
};

export default function RecentProducts() {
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

    const prices = variants
      .flatMap((v) => v.prices?.map((p) => p.amount / 10) || []) // ✅ convert rial → toman
      .filter((p): p is number => typeof p === "number");

    if (prices.length === 0) return "-";

    const min = Math.min(...prices);
    const max = Math.max(...prices);

    return min === max
      ? `${min.toLocaleString()} تومان`
      : `${min.toLocaleString()} - ${max.toLocaleString()} تومان`;
  };

  if (loading) {
    return (
      <div className="">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-bold text-gray-900">محصولات اخیر</h3>
            <p className="text-gray-500 text-sm mt-1">
              آخرین محصولات اضافه شده
            </p>
          </div>
          <div className="w-6 h-6 bg-gray-200 rounded-lg animate-pulse"></div>
        </div>
        <div className="space-y-4">
          {[...Array(5)].map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 p-4 animate-pulse"
            >
              <div className="w-12 h-12 bg-gray-200 rounded-2xl"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
              <div className="h-3 bg-gray-200 rounded w-16"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className=" transition-all duration-500">
      {/* Products List */}
      <div className="space-y-4  bg-white/80 backdrop-blur-sm rounded-3xl border border-gray-200/60 shadow-sm hover:shadow-md transition-all duration-500 p-8">
{[...products]
  .sort((a, b) => (a.id > b.id ? -1 : 1)) // newest product first
  .slice(0, 5)
  .map((product, index) => (
            <div
              key={product.id}
              className="flex items-center gap-4 p-4 rounded-2xl hover:bg-gray-50/50 transition-all duration-300 group border border-transparent hover:border-gray-200/60"
            >
              {/* Product Image */}
              <div className="relative">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center overflow-hidden shadow-sm">
                  {product.imageUrl ? (
                    <Image
                      width={48}
                      height={48}
                      src={product.imageUrl}
                      alt={product.title}
                      className="object-cover w-full h-full"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : product.videoUrl ? (
                    <video
                      src={product.videoUrl}
                      className="object-cover w-full h-full"
                      muted
                      autoPlay
                      loop
                    />
                  ) : (
                    // Fallback if neither image nor video exists
                    <div className="w-6 h-6 text-gray-400">
                      <svg fill="currentColor" viewBox="0 0 24 24">
                        <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-1 16H6c-.55 0-1-.45-1-1V6c0-.55.45-1 1-1h12c.55 0 1 .45 1 1v12c0 .55-.45 1-1 1zm-4.44-6.19l-2.35 3.02-1.56-1.88c-.2-.25-.58-.24-.78.01l-1.74 2.23c-.26.33-.02.81.39.81h8.98c.41 0 .65-.47.4-.8l-2.55-3.39c-.19-.26-.59-.26-.78 0z" />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center text-xs text-white font-medium shadow-sm">
                  {index + 1}
                </div>
              </div>

              {/* Product Info */}
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-gray-900 text-sm truncate group-hover:text-blue-600 transition-colors duration-300">
                  {product.title}
                </h4>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-lg">
                    {product.category?.title ?? "بدون دسته"}
                  </span>
                  <span className="text-xs text-gray-500">
                    {product.variants.length} تنوع
                  </span>
                </div>
              </div>

              {/* Price */}
              <div className="text-left">
                <p className="font-semibold text-gray-900 text-sm">
                  {getPriceRange(product.variants)}
                </p>
              </div>
            </div>
          ))}
      </div>

      {/* Empty State */}
      {products.length === 0 && (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
              />
            </svg>
          </div>
          <h4 className="text-gray-900 font-medium mb-2">محصولی یافت نشد</h4>
          <p className="text-gray-500 text-sm mb-4">
            هنوز هیچ محصولی اضافه نکرده‌اید
          </p>
          <Link
            href="/products/add"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors duration-300"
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
                d="M12 4v16m8-8H4"
              />
            </svg>
            افزودن محصول جدید
          </Link>
        </div>
      )}
    </div>
  );
}
