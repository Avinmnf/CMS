"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import AdminLayout from "@/layout/AdminLayout";
import DatePicker, { DateObject } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import ImageSelector from "@/components/uppy/imageselector";
import {
  Eye,
  EyeOff,
  User,
  Mail,
  MapPin,
  Phone,
  Calendar,
  Shield,
  Save,
  ArrowLeft,
} from "lucide-react";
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
  phone?: string;
}

type SelectedMedia = {
  id: string;
  url: string;
  type: "image" | "video";
};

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
    phone: "",
  });
  const [birthDate, setBirthDate] = useState<DateObject | null>(null);
  const [emailError, setEmailError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState("");
  const [selectedImages, setSelectedImages] = useState<SelectedMedia[]>([]);

  // Fetch roles
  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const res = await fetch("/api/roles/index1");
        if (!res.ok) throw new Error("خطا در دریافت نقش‌ها");
        const data: Role[] = await res.json();
        const filtered = data.filter(
          (role: Role) =>
            !["client", "vipclient"].includes(role.name.toLowerCase())
        );

        setRoles(filtered);
      } catch (err) {
        console.error("خطا در دریافت نقش‌ها:", err);
      }
    };
    fetchRoles();
  }, []);

  // Fetch folders
  useEffect(() => {
    const fetchFolders = async () => {
      try {
        const res = await fetch("/api/folders");
        const data = await res.json();
        if (data.folders?.length) {
          setFolders(data.folders);
          setSelectedFolder(data.folders[0]);
        }
      } catch (err) {
        console.error("خطا در دریافت فولدرها:", err);
      }
    };
    fetchFolders();
  }, []);

  // Fetch user data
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
          phone: user.phone || "",
        });
        setBirthDate(user.birthDate ? new DateObject(user.birthDate) : null);
        setImageUrl(user.imageUrl || "");

        const role = roles.find(
          (r) => r.id === user.role?.id || r.name === user.role?.name
        );
        setSelectedRoleId(role?.id || "");
      } catch (err) {
        console.error(err);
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
    if (name === "email")
      setEmailError(validateEmail(value) ? "" : "ایمیل معتبر نیست");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { name, email, password, gender, address, phone } = formData;

    if (
      !name ||
      !email ||
      !gender ||
      !selectedRoleId ||
      !birthDate ||
      !address
    ) {
      alert("لطفاً تمام فیلدهای ضروری را پر کنید.");
      return;
    }
    if (!validateEmail(email)) {
      setEmailError("ایمیل معتبر نیست");
      return;
    }

    setLoading(true);

    try {
      const payload: any = {
        name,
        email,
        gender,
        address,
        phone,
        birthDate: birthDate?.toDate(),
        imageUrl,
        roleId: selectedRoleId,
      };
      if (password) payload.password = password;

      const res = await fetch(`/api/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (!res.ok) {
        alert(
          `❌ ${
            result.error || result.errors?.[0]?.message || "خطا در ویرایش کاربر"
          }`
        );
      } else {
        alert("✅ کاربر با موفقیت ویرایش شد");
        router.push("/users");
      }
    } catch (err) {
      console.error(err);
      alert("❌ خطا در ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  };

  const inputFields = [
    {
      name: "name",
      label: "نام کامل",
      icon: User,
      type: "text",
      required: true,
    },
    {
      name: "email",
      label: "ایمیل",
      icon: Mail,
      type: "email",
      required: true,
    },
    {
      name: "address",
      label: "آدرس",
      icon: MapPin,
      type: "text",
      required: true,
    },
    {
      name: "phone",
      label: "شماره تلفن",
      icon: Phone,
      type: "tel",
      required: false,
    },
  ];

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-50/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  ویرایش کاربر
                </h1>
                <p className="mt-2 text-sm text-gray-600">
                  به‌روزرسانی اطلاعات کاربر و تنظیمات حساب
                </p>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-gray-700 bg-white px-3 py-2 rounded-xl border border-gray-200">
                  شناسه کاربر: {userId}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-6">
            {/* Main Form */}
            <div className="lg:w-3/4">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                  <h2 className="text-xl font-semibold text-gray-800">
                    فرم ویرایش کاربر
                  </h2>
                </div>

                <form
                  onSubmit={handleSubmit}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6"
                >
                  {/* Input Fields */}
                  {inputFields.map(
                    ({ name, label, icon: Icon, type, required }) => (
                      <div key={name} className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700">
                          {label}{" "}
                          {required && <span className="text-red-500">*</span>}
                        </label>
                        <div className="relative">
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                            <Icon size={18} />
                          </div>
                          <input
                            name={name}
                            type={type}
                            value={(formData as any)[name]}
                            onChange={handleChange}
                            autoComplete="off"
                            className={`w-full pr-10 pl-4 py-3 border ${
                              name === "email" && emailError
                                ? "border-red-500"
                                : "border-gray-200"
                            } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50`}
                            placeholder={`${label} را وارد کنید...`}
                          />
                        </div>
                        {name === "email" && emailError && (
                          <p className="text-red-500 text-sm mt-1">
                            {emailError}
                          </p>
                        )}
                      </div>
                    )
                  )}

                  {/* Password Field */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      رمز عبور جدید
                    </label>
                    <div className="relative">
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        <Shield size={18} />
                      </div>
                      <input
                        name="password"
                        type={showPassword ? "text" : "password"}
                        value={formData.password}
                        onChange={handleChange}
                        autoComplete="new-password"
                        className="w-full pr-10 pl-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                        placeholder="در صورت نیاز، رمز جدید را وارد کنید"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                        tabIndex={-1}
                      >
                        {showPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-gray-500">
                      در صورت عدم نیاز به تغییر رمز، این فیلد را خالی بگذارید
                    </p>
                  </div>

                  {/* Role Selection */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      نقش <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        <Shield size={18} />
                      </div>
                      <select
                        value={selectedRoleId}
                        onChange={(e) => setSelectedRoleId(e.target.value)}
                        className="w-full pr-10 pl-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 appearance-none"
                      >
                        <option value="" disabled>
                          -- انتخاب نقش --
                        </option>
                        {roles.map((role) => (
                          <option key={role.id} value={role.id}>
                            {role.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Gender Selection */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      جنسیت <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                    >
                      <option value="" disabled>
                        -- انتخاب جنسیت --
                      </option>
                      <option value="FEMALE">زن</option>
                      <option value="MALE">مرد</option>
                    </select>
                  </div>

                  {/* Birth Date */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      <Calendar className="inline ml-1" size={16} />
                      تاریخ تولد <span className="text-red-500">*</span>
                    </label>
                    <DatePicker
                      calendar={persian}
                      locale={persian_fa}
                      value={birthDate}
                      onChange={setBirthDate}
                      format="YYYY/MM/DD"
                      inputClass="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="روز / ماه / سال"
                    />
                  </div>

                  {/* Submit Button */}
                  <div className="col-span-1 md:col-span-2 flex justify-end gap-4 pt-4 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => router.back()}
                      className="flex items-center gap-2 px-6 py-3 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 transition-all duration-200 font-medium"
                    >
                      <ArrowLeft size={18} />
                      بازگشت
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-green-600 to-green-700 text-white hover:from-green-700 hover:to-green-800 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Save size={18} />
                      {loading ? "در حال بروزرسانی..." : "ذخیره تغییرات"}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Image Section */}
            <div className="lg:w-1/4">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  تصویر پروفایل
                </h3>

                {imageUrl ? (
                  <div className="relative group mb-4">
                    <Image
                      src={imageUrl}
                      alt="عکس پروفایل"
                      width={280}
                      height={280}
                      className="rounded-xl w-full h-64 object-cover border-2 border-white shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setImageUrl("")}
                      className="absolute top-3 right-3 bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center hover:bg-red-600 shadow-lg transition-all duration-200 opacity-0 group-hover:opacity-100"
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center mb-4 hover:border-blue-400 hover:bg-blue-50/50 transition-all duration-200">
                    <User className="text-gray-400 mx-auto mb-3" size={48} />
                    <p className="text-gray-500 text-sm mb-3">
                      تصویری انتخاب نشده است
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium"
                >
                  انتخاب تصویر
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Image Selection Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl h-[80vh] overflow-hidden flex flex-col">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">
                  انتخاب تصویر پروفایل
                </h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors duration-200"
                >
                  ×
                </button>
              </div>

              <div className="flex-1 overflow-hidden">
                <ImageSelector
                  folders={folders}
                  selectedFolder={selectedFolder}
                  setSelectedFolder={setSelectedFolder}
                  selectedImages={selectedImages}
                  setSelectedImages={setSelectedImages}
                  setIsModalOpen={setIsModalOpen}
                  multiple={false}
                  onConfirm={(selected: { id: string; url: string }[]) => {
                    if (selected.length > 0) setImageUrl(selected[0].url);
                    setIsModalOpen(false);
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
