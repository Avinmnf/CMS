"use client";

import React, { useEffect, useState } from "react";
import {
  FaMinus,
  FaSave,
  FaTimes,
  FaArrowUp,
  FaArrowDown,
  FaHistory,
} from "react-icons/fa";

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
  galleryUrls?: string[];
  createdAt?: string;
  category: Category;
  variants: Variant[];
  status?: "published" | "draft" | "scheduled";
};

interface ProductManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  editedVariants: Record<string, { price: number; stock: number }>;
  onDecreaseStock: (variantId: string, decreaseStock: number) => Promise<void>;
  saving: boolean;
}

// Define the return type for getStockChangeStats
type StockStats = {
  totalIn: number;
  totalOut: number;
  allChanges: StockTransaction[];
};

export default function ProductManagementModal({
  isOpen,
  onClose,
  product,
  editedVariants,
  onDecreaseStock,
  saving,
}: ProductManagementModalProps) {
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [decreaseStock, setDecreaseStock] = useState(0);
  const [expandedHistory, setExpandedHistory] = useState<Set<string>>(
    new Set()
  );

  useEffect(() => {
    if (isOpen) {
      setSelectedVariant(null);
      setDecreaseStock(0);
      setExpandedHistory(new Set());
    }
  }, [isOpen]);

  const getStockChangeStats = (variant: Variant): StockStats => {
    if (!variant.stockTransactions || variant.stockTransactions.length === 0) {
      return { totalIn: 0, totalOut: 0, allChanges: [] };
    }

    const totalIn = variant.stockTransactions
      .filter((tx) => tx.type === "purchase")
      .reduce((sum, tx) => sum + tx.quantity, 0);

    const totalOut = variant.stockTransactions
      .filter((tx) => tx.type === "sale" || tx.type === "adjustment")
      .reduce((sum, tx) => sum + Math.abs(tx.quantity), 0);

    // Remove the slice to get ALL transactions, sorted by date (newest first)
    const allChanges = variant.stockTransactions
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return { totalIn, totalOut, allChanges };
  };

  const toggleHistory = (variantId: string) => {
    setExpandedHistory((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(variantId)) {
        newSet.delete(variantId);
      } else {
        newSet.add(variantId);
      }
      return newSet;
    });
  };

  const handleSaveDecrease = async () => {
    if (!selectedVariant) return;

    if (decreaseStock <= 0) {
      alert("تعداد کاهش موجودی باید بیشتر از صفر باشد.");
      return;
    }

    const currentStock = editedVariants[selectedVariant.id]?.stock || 0;
    if (decreaseStock > currentStock) {
      alert("تعداد کاهش موجودی نمی‌تواند از موجودی فعلی بیشتر باشد.");
      return;
    }

    await onDecreaseStock(selectedVariant.id, decreaseStock);
    setSelectedVariant(null);
    setDecreaseStock(0);
  };

  if (!isOpen || !product) return null;

  const getVariantName = (variant: Variant) => {
    return (
      variant.attributeValues
        .map((av) => `${av.attribute.name}: ${av.value}`)
        .join(" - ") || "بدون ویژگی"
    );
  };

  const getUserDisplayName = (transaction: StockTransaction) => {
    if (!transaction.user) return "سیستم";
    return transaction.user.name || transaction.user.email || "کاربر ناشناس";
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              مدیریت محصول: {product.title}
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              مدیریت انواع و موجودی محصول
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-2"
          >
            <FaTimes className="text-lg" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-140px)]">
          <div className="p-6">
            {/* Decrease Stock Form */}
            {selectedVariant && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
                <h4 className="font-semibold text-red-900 mb-4">
                  کاهش موجودی برای: {getVariantName(selectedVariant)}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      تعداد کاهش
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={editedVariants[selectedVariant.id]?.stock || 0}
                      value={decreaseStock}
                      onChange={(e) =>
                        setDecreaseStock(parseInt(e.target.value) || 0)
                      }
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="تعداد مورد نظر برای کاهش"
                    />
                    <div className="text-xs text-gray-500 mt-1">
                      موجودی فعلی:{" "}
                      {(
                        editedVariants[selectedVariant.id]?.stock || 0
                      ).toLocaleString("fa-IR")}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 mt-4">
                  <button
                    onClick={() => {
                      setSelectedVariant(null);
                      setDecreaseStock(0);
                    }}
                    className="px-4 py-2 text-gray-600 hover:text-gray-700 text-sm font-medium transition-colors"
                    disabled={saving}
                  >
                    انصراف
                  </button>
                  <button
                    onClick={handleSaveDecrease}
                    disabled={saving}
                    className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <FaSave className="text-xs" />
                    {saving ? "در حال ذخیره..." : "ذخیره کاهش موجودی"}
                  </button>
                </div>
              </div>
            )}

            {/* Variants List */}
            <div className="space-y-4">
              <h4 className="font-semibold text-gray-900 mb-4">
                انواع محصول ({product.variants.length})
              </h4>

              {product.variants.map((variant) => {
                const stats = getStockChangeStats(variant);
                const variantName = getVariantName(variant);
                const currentStock = editedVariants[variant.id]?.stock || 0;
                const currentPrice = editedVariants[variant.id]?.price || 0;
                const isHistoryExpanded = expandedHistory.has(variant.id);

                return (
                  <div
                    key={variant.id}
                    className="border border-gray-200 rounded-xl overflow-hidden"
                  >
                    {/* Variant Header */}
                    <div className="bg-gray-50 p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h5 className="font-medium text-gray-900">
                            {variantName}
                          </h5>
                          <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                            <span>
                              قیمت: {currentPrice.toLocaleString("fa-IR")} تومان
                            </span>
                            <span>
                              موجودی: {currentStock.toLocaleString("fa-IR")}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-green-600 flex items-center gap-1">
                                <FaArrowUp className="text-xs" />
                                {stats.totalIn.toLocaleString("fa-IR")}
                              </span>
                              <span className="text-red-600 flex items-center gap-1">
                                <FaArrowDown className="text-xs" />
                                {stats.totalOut.toLocaleString("fa-IR")}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedVariant(variant);
                              setDecreaseStock(0);
                            }}
                            className="flex items-center gap-2 text-red-600 hover:text-red-700 text-sm bg-red-50 px-3 py-2 rounded-lg transition-all hover:bg-red-100"
                          >
                            <FaMinus className="text-xs" />
                            کاهش موجودی
                          </button>
                          <button
                            onClick={() => toggleHistory(variant.id)}
                            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 text-sm bg-blue-50 px-3 py-2 rounded-lg transition-all hover:bg-blue-100"
                          >
                            <FaHistory className="text-xs" />
                            {isHistoryExpanded
                              ? "مخفی کردن تاریخچه"
                              : "مشاهده تاریخچه"}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Stock History */}
                    {isHistoryExpanded && (
                      <div className="p-4 bg-white border-t border-gray-200">
                        <h6 className="font-medium text-gray-900 mb-3">
                          تاریخچه تغییرات موجودی ({stats.allChanges.length} تراکنش)
                        </h6>
                        {stats.allChanges.length > 0 ? (
                          <div 
                            className="space-y-2 max-h-60 overflow-y-auto" // Added max height and scroll
                          >
                            {stats.allChanges.map((transaction) => (
                              <div
                                key={transaction.id}
                                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                              >
                                <div className="flex items-center gap-3">
                                  {transaction.type === "purchase" ? (
                                    <FaArrowUp className="text-green-500 text-xs" />
                                  ) : transaction.type === "sale" ? (
                                    <FaArrowDown className="text-red-500 text-xs" />
                                  ) : (
                                    <FaHistory className="text-blue-500 text-xs" />
                                  )}
                                  <div className="flex flex-col">
                                    <span className="text-sm text-gray-700">
                                      {transaction.type === "purchase"
                                        ? "افزایش موجودی"
                                        : transaction.type === "sale"
                                        ? "کاهش موجودی"
                                        : "تغییر دستی"}
                                    </span>

                                    <span className="text-xs text-gray-400 mt-1">
                                      توسط: {getUserDisplayName(transaction)}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-4">
                                  <span
                                    className={`text-sm font-medium ${
                                      transaction.type === "purchase"
                                        ? "text-green-600"
                                        : transaction.type === "sale"
                                        ? "text-red-600"
                                        : "text-blue-600"
                                    }`}
                                  >
                                    {transaction.type === "purchase" ? "+" : "-"}
                                    {Math.abs(transaction.quantity).toLocaleString("fa-IR")}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {new Date(transaction.date).toLocaleDateString("fa-IR")}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center text-gray-500 text-sm py-4">
                            هیچ تراکنشی ثبت نشده است
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}