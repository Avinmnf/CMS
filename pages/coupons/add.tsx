"use client";

import { useState, useEffect } from "react";
import AdminLayout from "@/layout/AdminLayout";
import { Calendar } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import TimePicker from "react-multi-date-picker/plugins/time_picker";

type Coupon = {
  id?: string;
  title: string;
  code: string;
  description?: string;
  message?: string;
  discountPercentage: number;
  startDate: string;
  endDate: string;
  maxUses?: number;
  maxDiscount?: number;
  minTotal?: number;
  active?: boolean;
  productId?: string;
  categoryId?: string;
};

type Product = { id: string; title: string };
type Category = { id: string; title: string };
type User = { id: string; name: string; email: string };

export default function CouponManager() {
  const [predefinedCoupons, setPredefinedCoupons] = useState<Coupon[]>([]);
  const [selectedPredefined, setSelectedPredefined] = useState<string>("");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<string>("");
  const [couponForm, setCouponForm] = useState<Coupon>({
    title: "",
    code: "",
    discountPercentage: 10,
    startDate: new Date().toISOString().slice(0, 16),
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 16),
    active: true,
  });

  // Calendar states for start date
  const [startDate, setStartDate] = useState<Date | null>(new Date());
  const [showStartCalendar, setShowStartCalendar] = useState(false);
  const [tempStartDate, setTempStartDate] = useState<Date | null>(new Date());

  // Calendar states for end date
  const [endDate, setEndDate] = useState<Date | null>(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  );
  const [showEndCalendar, setShowEndCalendar] = useState(false);
  const [tempEndDate, setTempEndDate] = useState<Date | null>(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  );

  const [message, setMessage] = useState("");

  useEffect(() => {
    // fetch predefined coupons
    fetch("/api/coupons/list")
      .then((res) => res.json())
      .then((data) => setPredefinedCoupons(data.coupons || []));

    // fetch products and categories
    fetch("/api/product-test/products")
      .then((res) => res.json())
      .then((data) => setProducts(data.products || []));

    fetch("/api/product-test/categories")
      .then((res) => res.json())
      .then((data) => setCategories(data.categories || []));

    // fetch users
    fetch("/api/coupons/users")
      .then((res) => res.json())
      .then((data) => setUsers(data.users || []));
  }, []);

  function handleFormChange(
    field: keyof Coupon,
    value: string | number | boolean
  ) {
    setCouponForm((prev) => ({ ...prev, [field]: value }));
  }

  const handleConfirmStartDate = () => {
    if (tempStartDate) {
      setStartDate(tempStartDate);
      setCouponForm((prev) => ({
        ...prev,
        startDate: tempStartDate.toISOString(),
      }));
    }
    setShowStartCalendar(false);
  };

  const handleConfirmEndDate = () => {
    if (tempEndDate) {
      setEndDate(tempEndDate);
      setCouponForm((prev) => ({
        ...prev,
        endDate: tempEndDate.toISOString(),
      }));
    }
    setShowEndCalendar(false);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    const payload: any = {
      title: couponForm.title,
      code: couponForm.code,
      discountPercentage: couponForm.discountPercentage,
      active: couponForm.active,
      startDate: new Date(couponForm.startDate).toISOString(),
      endDate: new Date(couponForm.endDate).toISOString(),
    };
    if (couponForm.maxUses) payload.maxUses = couponForm.maxUses;
    if (couponForm.productId)
      payload.product = { connect: { id: couponForm.productId } };
    if (couponForm.categoryId)
      payload.category = { connect: { id: couponForm.categoryId } };
    if (couponForm.message) payload.message = couponForm.message;
    if (couponForm.maxDiscount) payload.maxDiscount = couponForm.maxDiscount;
    if (couponForm.minTotal) payload.minTotal = couponForm.minTotal;

    try {
      const res = await fetch("/api/coupons/createnew", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: payload }),
      });

      const json = await res.json();
      if (!res.ok) setMessage("❌ " + (json.error || "Error creating coupon"));
      else {
        setMessage("✅ Coupon created successfully!");
        setCouponForm({
          title: "",
          code: "",
          discountPercentage: 10,
          startDate: new Date().toISOString().slice(0, 16),
          endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            .toISOString()
            .slice(0, 16),
          active: true,
          message: "",
        });
      }
    } catch (err) {
      setMessage("❌ Server error");
      console.error(err);
    }
  }


  async function assignCoupon() {
    if (!selectedPredefined || !selectedUser) {
      setMessage("❌ Please select both coupon and user");
      return;
    }

    setMessage("");

    try {
      const res = await fetch("/api/coupons/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          couponId: selectedPredefined,
          userId: selectedUser,
        }),
      });

      const json = await res.json();
      if (!res.ok)
        setMessage("❌ " + (json.error || "Failed to assign coupon"));
      else
        setMessage(
          `✅ Coupon assigned to ${
            users.find((u) => u.id === selectedUser)?.name
          }`
        );
    } catch (err) {
      setMessage("❌ Server error");
      console.error(err);
    }
  }

  return (
    <AdminLayout>
      <div className="max-w-4xl mx-auto p-4 space-y-6">
        {/* Predefined Coupons Dropdown */}
        <div className="bg-white p-4 rounded shadow space-y-4">
          <h2 className="text-lg font-semibold mb-2">کوپن های آماده</h2>
          {message && (
            <div
              className={`p-2 rounded ${
                message.startsWith("✅") ? "bg-green-100" : "bg-red-100"
              }`}
            >
              {message}
            </div>
          )}
          <div className="grid grid-cols-3 gap-2 items-end">
            <div>
              <label className="block font-medium">کوپن</label>
              <select
                className="border p-2 rounded w-full"
                value={selectedPredefined}
                onChange={(e) => setSelectedPredefined(e.target.value)}
              >
                <option value="">Select a coupon</option>
                {predefinedCoupons.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium">کاربر</label>
              <select
                className="border p-2 rounded w-full"
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
              >
                <option value="">Select a user</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <button
                onClick={assignCoupon}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 w-full"
              >
                Use Coupon
              </button>
            </div>
          </div>
        </div>

        {/* Custom Coupon Form */}
        <div className="bg-white p-4 rounded shadow space-y-4">
          <h2 className="text-lg font-semibold">ساخت کوپن</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-medium">عنوان</label>
              <input
                type="text"
                value={couponForm.title}
                onChange={(e) => handleFormChange("title", e.target.value)}
                className="border p-2 rounded w-full"
                required
              />
            </div>

            <div>
              <label className="block font-medium">کد تخفیف</label>
              <input
                type="text"
                value={couponForm.code}
                onChange={(e) => handleFormChange("code", e.target.value)}
                className="border p-2 rounded w-full"
                required
              />
            </div>

            <div>
              <label className="block font-medium">درصد تخفیف</label>
              <input
                type="number"
                min={1}
                max={100}
                value={couponForm.discountPercentage}
                onChange={(e) =>
                  handleFormChange("discountPercentage", Number(e.target.value))
                }
                className="border p-2 rounded w-full"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-medium">شروع</label>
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
                <label className="block font-medium">پایان</label>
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
              <label className="block font-medium">Max Uses</label>
              <input
                type="number"
                value={couponForm.maxUses || ""}
                onChange={(e) =>
                  handleFormChange(
                    "maxUses",
                    e.target.value ? Number(e.target.value) : 0
                  )
                }
                className="border p-2 rounded w-full"
              />
            </div>

            <div>
              <label className="block font-medium">بیشترین اعمال</label>
              <input
                type="number"
                value={couponForm.maxDiscount || ""}
                onChange={(e) =>
                  handleFormChange(
                    "maxDiscount",
                    e.target.value ? Number(e.target.value) : 0
                  )
                }
                className="border p-2 rounded w-full text-right"
                placeholder="مثال: 50000"
              />
              {couponForm.maxDiscount && (
                <div className="text-sm text-gray-500 mt-1">
                  {new Intl.NumberFormat("fa-IR").format(
                    couponForm.maxDiscount
                  )}{" "}
                  تومان
                </div>
              )}
            </div>

            <div>
              <label className="block font-medium">
                کمترین مبلغ سبد برای اعمال تخفیف
              </label>
              <input
                type="number"
                value={couponForm.minTotal || ""}
                onChange={(e) =>
                  handleFormChange(
                    "minTotal",
                    e.target.value ? Number(e.target.value) : 0
                  )
                }
                className="border p-2 rounded w-full text-right"
                placeholder="مثال: 200000"
              />
              {couponForm.minTotal && (
                <div className="text-sm text-gray-500 mt-1">
                  {new Intl.NumberFormat("fa-IR").format(couponForm.minTotal)}{" "}
                  تومان
                </div>
              )}
            </div>

            <div>
              <label className="block font-medium">محصول</label>
              <select
                className="border p-2 rounded w-full"
                value={couponForm.productId || ""}
                onChange={(e) => handleFormChange("productId", e.target.value)}
              >
                <option value="">Any product</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium">دسته بندی</label>
              <select
                className="border p-2 rounded w-full"
                value={couponForm.categoryId || ""}
                onChange={(e) => handleFormChange("categoryId", e.target.value)}
              >
                <option value="">Any category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium">وضعیت</label>
              <input
                type="checkbox"
                checked={couponForm.active}
                onChange={(e) => handleFormChange("active", e.target.checked)}
                className="mr-2"
              />
            </div>
            <div>
              <label className="block font-medium">پیام</label>
              <textarea
                value={couponForm.message || ""}
                onChange={(e) => handleFormChange("message", e.target.value)}
                className="border p-2 rounded w-full"
                rows={3}
                placeholder="به اختیار خود یک پیام برای این کوپن بنویسید"
              />
            </div>

            <button
              type="submit"
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            >
              ساخت کوپن جدید
            </button>
          </form>
        </div>
      </div>
    </AdminLayout>
  );
}
