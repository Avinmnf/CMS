"use client";

import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import AdminLayout from "@/layout/AdminLayout";
import { Calendar } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import TimePicker from "react-multi-date-picker/plugins/time_picker";

export default function EditCouponPage() {
  const router = useRouter();
  const { id } = router.query;
  const [coupon, setCoupon] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Calendar states for start date
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [showStartCalendar, setShowStartCalendar] = useState(false);
  const [tempStartDate, setTempStartDate] = useState<Date | null>(null);

  // Calendar states for end date
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [showEndCalendar, setShowEndCalendar] = useState(false);
  const [tempEndDate, setTempEndDate] = useState<Date | null>(null);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/coupons/${id}`)
      .then((res) => res.json())
      .then((data) => {
        setCoupon(data.coupon);
        // Initialize dates when coupon is loaded
        if (data.coupon?.startDate) {
          const start = new Date(data.coupon.startDate);
          setStartDate(start);
          setTempStartDate(start);
        }
        if (data.coupon?.endDate) {
          const end = new Date(data.coupon.endDate);
          setEndDate(end);
          setTempEndDate(end);
        }
        setLoading(false);
      });
  }, [id]);

  const handleConfirmStartDate = () => {
    if (tempStartDate) {
      setStartDate(tempStartDate);
      setCoupon((prev: any) => ({
        ...prev,
        startDate: tempStartDate.toISOString(),
      }));
    }
    setShowStartCalendar(false);
  };

  const handleConfirmEndDate = () => {
    if (tempEndDate) {
      setEndDate(tempEndDate);
      setCoupon((prev: any) => ({
        ...prev,
        endDate: tempEndDate.toISOString(),
      }));
    }
    setShowEndCalendar(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      // build correct payload
      const payload = {
        id,
        title: coupon.title,
        code: coupon.code,
        description: coupon.description,
        discountPercentage: Number(coupon.discountPercentage),
        startDate: coupon.startDate,
        endDate: coupon.endDate,
        maxUses: coupon.maxUses ? Number(coupon.maxUses) : null,
        maxDiscount: coupon.maxDiscount ? Number(coupon.maxDiscount) : null,
        minTotal: coupon.minTotal ? Number(coupon.minTotal) : null,
        active: !!coupon.active,
        message: coupon.message,
        productId: coupon.product?.id || null,
        categoryId: coupon.category?.id || null,
      };

      await fetch(`/api/coupons/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.error(err);
      alert("❌ خطا در ذخیره تغییرات");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <AdminLayout>Loading...</AdminLayout>;

  return (
    <AdminLayout>
      <div className="mx-auto bg-white shadow-md rounded-lg p-6">
        <h1 className="text-2xl font-semibold mb-6">ویرایش کوپن</h1>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              عنوان
            </label>
            <input
              className="border rounded-lg p-2 w-full"
              value={coupon.title || ""}
              onChange={(e) => setCoupon({ ...coupon, title: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              کد
            </label>
            <input
              className="border rounded-lg p-2 w-full"
              value={coupon.code || ""}
              onChange={(e) => setCoupon({ ...coupon, code: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              درصد تخفیف
            </label>
            <input
              type="number"
              className="border rounded-lg p-2 w-full"
              value={coupon.discountPercentage || ""}
              onChange={(e) =>
                setCoupon({
                  ...coupon,
                  discountPercentage: Number(e.target.value),
                })
              }
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                تاریخ شروع
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowStartCalendar(!showStartCalendar)}
                  className="w-full p-2 border border-gray-300 rounded-md text-right"
                >
                  {startDate
                    ? new Date(startDate).toLocaleString("fa-IR")
                    : "انتخاب تاریخ شروع"}
                </button>
                {showStartCalendar && (
                  <div className="absolute top-20 z-10 mt-1 rounded-b-md">
                    <Calendar
                      className="p-4"
                      value={tempStartDate}
                      onChange={(date: any) =>
                        setTempStartDate(date ? new Date(date) : null)
                      }
                      calendar={persian}
                      locale={persian_fa}
                      format="YYYY/MM/DD HH:mm"
                      plugins={[<TimePicker position="bottom" />]}
                      minDate={new Date()} // Prevent past dates
                    />
                    <div className="flex border-t divide-x">
                      <button
                        type="button"
                        onClick={() => {
                          setStartDate(null);
                          setShowStartCalendar(false);
                        }}
                        className="w-1/2 p-2 bg-stone-50 text-red-600 text-sm font-semibold rounded-b-md hover:bg-gray-100"
                      >
                        حذف
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmStartDate}
                        className="w-1/2 p-2 text-green-600 text-sm bg-stone-50 font-semibold rounded-b-md hover:bg-gray-100"
                      >
                        تأیید
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                تاریخ پایان
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowEndCalendar(!showEndCalendar)}
                  className="w-full p-2 border border-gray-300 rounded-md text-right"
                >
                  {endDate
                    ? new Date(endDate).toLocaleString("fa-IR")
                    : "انتخاب تاریخ پایان"}
                </button>
                {showEndCalendar && (
                  <div className="absolute top-20 z-10 mt-1 rounded-b-md">
                    <Calendar
                      className="p-4"
                      value={tempEndDate}
                      onChange={(date: any) =>
                        setTempEndDate(date ? new Date(date) : null)
                      }
                      calendar={persian}
                      locale={persian_fa}
                      format="YYYY/MM/DD HH:mm"
                      plugins={[<TimePicker position="bottom" />]}
                      minDate={startDate || new Date()} // Prevent dates before start date
                    />
                    <div className="flex border-t divide-x">
                      <button
                        type="button"
                        onClick={() => {
                          setEndDate(null);
                          setShowEndCalendar(false);
                        }}
                        className="w-1/2 p-2 bg-stone-50 text-red-600 text-sm font-semibold rounded-b-md hover:bg-gray-100"
                      >
                        حذف
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmEndDate}
                        className="w-1/2 p-2 text-green-600 text-sm bg-stone-50 font-semibold rounded-b-md hover:bg-gray-100"
                      >
                        تأیید
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              حداکثر استفاده
            </label>
            <input
              type="number"
              className="border rounded-lg p-2 w-full"
              value={coupon.maxUses ?? ""}
              onChange={(e) =>
                setCoupon({
                  ...coupon,
                  maxUses: Number(e.target.value) || null,
                })
              }
            />
          </div>

          <div>
            <label className="block font-medium">
              {" "}
              کمترین مبلغ سبد برای اعمال تخفیف
            </label>
            <input
              type="number"
              value={coupon.minTotal || ""}
              onChange={(e) =>
                setCoupon({
                  ...coupon,
                  minTotal: e.target.value ? Number(e.target.value) : 0,
                })
              }
              className="border p-2 rounded w-full text-right"
              placeholder="مثال: 50000"
            />
            {coupon.minTotal !== undefined && coupon.minTotal !== null && (
              <div className="text-sm text-gray-500 mt-1">
                {new Intl.NumberFormat("fa-IR").format(coupon.minTotal)} تومان
              </div>
            )}
          </div>
          <div>
            <label className="block font-medium">بیشترین میزان اعمال</label>
            <input
              type="number"
              value={coupon.maxDiscount || ""}
              onChange={(e) =>
                setCoupon({
                  ...coupon,
                  maxDiscount: e.target.value ? Number(e.target.value) : 0,
                })
              }
              className="border p-2 rounded w-full text-right"
              placeholder="مثال: 10"
            />
            {coupon.maxDiscount !== undefined &&
              coupon.maxDiscount !== null && (
                <div className="text-sm text-gray-500 mt-1">
                  {new Intl.NumberFormat("fa-IR").format(coupon.maxDiscount)}{" "}
                  تومان
                </div>
              )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              پیام
            </label>
            <input
              className="border rounded-lg p-2 w-full"
              value={coupon.message || ""}
              onChange={(e) =>
                setCoupon({ ...coupon, message: e.target.value })
              }
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={coupon.active}
              onChange={(e) =>
                setCoupon({ ...coupon, active: e.target.checked })
              }
            />
            <span className="text-sm">فعال</span>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
            >
              {saving ? "در حال ذخیره..." : "ذخیره"}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}
