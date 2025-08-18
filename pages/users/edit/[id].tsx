"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import AdminLayout from "@/layout/AdminLayout";
import DatePicker, { DateObject } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import { Eye, EyeOff } from "lucide-react";
import Image from "next/image";

interface Role {
  id: string;
  name: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  address: string;
  gender: string;
  birthDate?: string;
  imageUrl?: string;
  role?: Role;
}

export default function EditUserForm() {
  const router = useRouter();
  const { id: userId } = router.query;

  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    gender: "",
    address: "",
  });
  const [birthDate, setBirthDate] = useState<DateObject | null>(null);
  const [emailError, setEmailError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  // دریافت نقش‌ها
  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const res = await fetch("/api/roles/index1");
        if (!res.ok) throw new Error("خطا در دریافت نقش‌ها");
        const data: Role[] = await res.json(); // آرایه مستقیم
        setRoles(data || []);
      } catch (error) {
        console.error("خطا در دریافت نقش‌ها:", error);
      }
    };
    fetchRoles();
  }, []);

  // دریافت اطلاعات کاربر وقتی userId و roles آماده شد
  useEffect(() => {
    if (!userId || !roles.length) return;

    const fetchUser = async () => {
      try {
        const res = await fetch(`/api/users/${userId}`);
        if (res.status === 404) {
          alert("کاربری با این شناسه یافت نشد.");
          router.push("/users");
          return;
        }
        if (!res.ok) throw new Error("خطا در دریافت اطلاعات کاربر");

        const user: User = await res.json();

        setFormData({
          name: user.name,
          email: user.email,
          password: "",
          gender: user.gender,
          address: user.address,
        });
        setBirthDate(user.birthDate ? new DateObject(user.birthDate) : null);
        setImageUrl(user.imageUrl || "");

        // ست کردن نقش انتخاب‌شده
        const role = roles.find(
          (r) => r.id === user.role?.id || r.name === user.role?.name
        );
        setSelectedRoleId(role?.id || "");
      } catch (error) {
        console.error("خطا در دریافت اطلاعات کاربر:", error);
        alert("خطا در دریافت اطلاعات کاربر");
      }
    };

    fetchUser();
  }, [userId, roles, router]);

  const validateEmail = (email: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === "email") setEmailError(validateEmail(value) ? "" : "ایمیل معتبر نیست");
  };

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  const { name, email, password, gender, address } = formData;

  if (!name || !email || !gender || !selectedRoleId || !birthDate || !address) {
    alert("لطفاً تمام فیلدها را پر کنید.");
    return;
  }
  if (!validateEmail(email)) {
    setEmailError("ایمیل معتبر نیست");
    return;
  }

  setLoading(true);

  try {
    const body: any = {
      name,
      email,
      gender,
      address,
      birthDate: birthDate.toDate(),
      imageUrl,
      roleId: selectedRoleId,
    };
    if (password) body.password = password;

    const res = await fetch(`/api/users/${userId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    console.log("PUT response:", data);

    if (!res.ok) {
      alert(`❌ ${data.message || "خطا در ویرایش کاربر"}`);
    } else {
      alert("✅ کاربر با موفقیت ویرایش شد");
      router.push("/users");
    }
  } catch (error) {
    console.error(error);
    alert("❌ خطا در ارتباط با سرور");
  } finally {
    setLoading(false);
  }
};


  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6 mt-10 px-4">
        <div className="w-full md:w-3/4 bg-white p-6 rounded-xl shadow">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">ویرایش کاربر</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* فیلدهای متنی */}
            {["name", "email", "address"].map((field) => (
              <div key={field}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {field === "name" ? "نام کامل" : field === "email" ? "ایمیل" : "آدرس"}{" "}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  name={field}
                  type={field === "email" ? "email" : "text"}
                  value={(formData as any)[field]}
                  onChange={handleChange}
                  className={`w-full border ${
                    field === "email" && emailError ? "border-red-500" : "border-gray-300"
                  } rounded-lg px-4 py-2`}
                />
                {field === "email" && emailError && (
                  <p className="text-red-500 text-sm mt-1">{emailError}</p>
                )}
              </div>
            ))}

            {/* رمز عبور */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                رمز عبور جدید
              </label>
              <div className="relative">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 pr-10"
                  placeholder="در صورت نیاز، رمز جدید را وارد کنید"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-2 flex items-center text-gray-600"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <p className="text-gray-500 text-sm mt-1">
                اگر نمی‌خواهید رمز عبور را تغییر دهید، این فیلد را خالی بگذارید.
              </p>
            </div>

            {/* نقش */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                نقش <span className="text-red-600">*</span>
              </label>
              <select
                value={selectedRoleId}
                onChange={(e) => setSelectedRoleId(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2"
              >
                <option value="">-- انتخاب نقش --</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </div>

            {/* جنسیت */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                جنسیت <span className="text-red-600">*</span>
              </label>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-4 py-2"
              >
                <option value="">-- انتخاب جنسیت --</option>
                <option value="FEMALE">زن</option>
                <option value="MALE">مرد</option>
              </select>
            </div>

            {/* تاریخ تولد */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ تولد</label>
              <DatePicker
                calendar={persian}
                locale={persian_fa}
                value={birthDate}
                onChange={setBirthDate}
                inputClass="w-full border border-gray-300 rounded-lg px-4 py-2"
                format="YYYY/MM/DD"
                calendarPosition="bottom-right"
                placeholder="روز/ماه/سال"
                editable={false}
              />
            </div>

            {/* دکمه */}
            <div className="col-span-1 text-center md:col-span-2 mt-4">
              <button
                type="submit"
                disabled={loading}
                className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg transition"
              >
                {loading ? "در حال بروزرسانی..." : "ذخیره تغییرات"}
              </button>
            </div>
          </form>
        </div>

        {/* تصویر */}
        <div className="w-full md:w-1/4 bg-white p-5 rounded-xl shadow h-fit">
          <p className="font-semibold text-gray-700">تصویر شاخص</p>
          {imageUrl && !imageUrl.startsWith("blob") && (
            <div className="relative mt-3">
              <Image
                src={imageUrl}
                width={260}
                height={280}
                className="rounded-md w-full"
                alt="تصویر شاخص"
              />
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
