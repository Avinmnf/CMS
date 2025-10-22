"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import AdminLayout from "@/layout/AdminLayout";
import DatePicker, { DateObject } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import ImageSelector from "@/components/uppy/imageselector";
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
    phone:"",
  });
  const [birthDate, setBirthDate] = useState<DateObject | null>(null);
  const [emailError, setEmailError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  // مودال گالری
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState("");
  const [selectedImages, setSelectedImages] = useState<SelectedMedia[]>([]);

  // دریافت نقش‌ها
  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const res = await fetch("/api/roles/index1");
        if (!res.ok) throw new Error("خطا در دریافت نقش‌ها");
        const data: Role[] = await res.json();
        setRoles(data || []);
      } catch (err) {
        console.error("خطا در دریافت نقش‌ها:", err);
      }
    };
    fetchRoles();
  }, []);

  // دریافت فولدرها برای گالری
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

  // دریافت اطلاعات کاربر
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
          phone: (user as any).phone || "",
        });
        setBirthDate(user.birthDate ? new DateObject(user.birthDate) : null);
        setImageUrl(user.imageUrl || "");

        const role = roles.find((r) => r.id === user.role?.id || r.name === user.role?.name);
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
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
      const payload: any = {
        name,
        email,
        gender,
        address,
        birthDate: birthDate?.toDate(),
        imageUrl,
        phone: formData.phone,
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
        alert(`❌ ${result.error || result.errors?.[0]?.message || "خطا در ویرایش کاربر"}`);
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

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6 mt-10 px-4">
        <div className="w-full md:w-3/4 bg-white p-6 rounded-xl shadow">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">ویرایش کاربر</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* name, email, address */}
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

            {/* password */}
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
            </div>

            {/* role */}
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
                  <option key={role.id} value={role.id}>{role.name}</option>
                ))}
              </select>
            </div>

            {/* gender */}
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
            <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              شماره تلفن
            </label>
            <input
              name="phone"
              type="tel"
              value={formData.phone}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2"
              placeholder="مثال: 09123456789"
            />
          </div>

            {/* birth date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ تولد</label>
              <DatePicker
                calendar={persian}
                locale={persian_fa}
                value={birthDate}
                onChange={setBirthDate}
                inputClass="w-full border border-gray-300 rounded-lg px-4 py-2"
                format="YYYY/MM/DD"
                placeholder="روز/ماه/سال"
              />
            </div>
            {/* phone number */}



            {/* submit */}
            <div className="col-span-1 md:col-span-2 text-center mt-4">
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

        {/* image */}
        <div className="w-full md:w-1/4 bg-white p-5 rounded-xl shadow h-fit">
          <p className="font-semibold text-gray-700">تصویر شاخص</p>
          {imageUrl && (
            <div className="relative mt-3">
              <Image src={imageUrl} alt="عکس کاربر" width={260} height={280} className="rounded-md w-full" />
              <button
                type="button"
                onClick={() => setImageUrl("")}
                className="absolute top-1 right-1 bg-red-600 text-white w-5 h-5 text-sm font-bold flex items-center justify-center hover:bg-red-700 shadow"
              >
                &times;
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="w-full py-2 mt-4 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            انتخاب یا آپلود تصویر
          </button>
        </div>

        {/* modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex justify-center items-center">
            <div className="bg-white p-4 rounded-2xl shadow w-8/12 h-8/12 overflow-hidden relative">
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-2 right-2 text-red-600 text-lg"
              >
                ✕
              </button>
              <ImageSelector
                folders={folders}
                selectedFolder={selectedFolder}
                setSelectedFolder={setSelectedFolder}
                selectedImages={selectedImages}
                setSelectedImages={setSelectedImages}
                setIsModalOpen={setIsModalOpen}
                multiple={false}
                onConfirm={(selected) => {
                  if (selected.length > 0) setImageUrl(selected[0].url);
                  setIsModalOpen(false);
                }}
              />
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
