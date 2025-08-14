"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

export default function RegisterForm() {
  const endpoint = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";
  const router = useRouter();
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
  const [imageUrl, setImageUrl] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState("");
  const [selectedImages, setSelectedImages] = useState<{ id: string; url: string }[]>([]);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: `
              query {
                roles {
                  id
                  name
                }
              }
            `,
          }),
        });

        const result = await res.json();
        const hidden = JSON.parse(localStorage.getItem('hiddenRoles') || '[]');
        const visibleRoles = (result.data?.roles || []).filter((role: Role) => !hidden.includes(role.id));

        setRoles(visibleRoles);
      } catch (err) {
        console.error("خطا در دریافت نقش‌ها:", err);
      }
    };

    fetchRoles();
  }, []);

  useEffect(() => {
    async function fetchFolders() {
      const res = await fetch("/api/folders");
      const data = await res.json();
      if (data.folders?.length) {
        setFolders(data.folders);
        setSelectedFolder(data.folders[0]);
      }
    }
    fetchFolders();
  }, []);

  const validateEmail = (email: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (name === "email") {
      setEmailError(validateEmail(value) ? "" : "ایمیل معتبر نیست");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { name, email, password, gender, address } = formData;

    if (!name || !email || !password || !gender || !selectedRoleId || !birthDate || !address) {
      alert("لطفاً تمام فیلدها را پر کنید.");
      return;
    }

    if (!validateEmail(email)) {
      setEmailError("ایمیل معتبر نیست");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("http://localhost:3000/api/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            mutation CreateUser($data: UserCreateInput!) {
              createUser(data: $data) {
                id
              }
            }
          `,
          variables: {
            data: {
              name,
              email,
              password,
              gender,
              address,
              birthDate: birthDate.toDate(),
              imageUrl,
              role: { connect: { id: selectedRoleId } },
            },
          },
        }),
      });

      const result = await res.json();
      if (result.errors) {
        alert(`❌ ${result.errors[0]?.message}`);
      } else {
        alert("✅ ثبت‌ نام موفق بود");
        router.push("/users");
      }
    } catch (err) {
      alert("❌ خطا در ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6 mt-10 px-4">
        <div className="w-full md:w-3/4 bg-white p-6 rounded-xl shadow">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">ثبت‌ نام کاربر جدید</h2>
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

            {/* password with toggle */}
            <div>
              <label className="block text-sm  font-medium text-gray-700 mb-1">
                رمز عبور <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-  flex items-center text-gray-600"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* role */}
          <div className="mb-4">
          <label className="block text-sm font-semibold text-gray-800 mb-2">
            نقش <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <select
              value={selectedRoleId}
              onChange={(e) => setSelectedRoleId(e.target.value)}
              className="w-full appearance-none bg-white border border-gray-300 rounded-xl px-4 py-2 pr-10 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm text-gray-700"
            >
              <option value="" disabled>-- انتخاب نقش --</option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-gray-500">
              <svg
                className="h-4 w-4"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.08 1.04l-4.25 4.25a.75.75 0 01-1.08 0L5.25 8.27a.75.75 0 01-.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          </div>
        </div>


        <div className="mb-4">
        <label className="block text-sm font-semibold text-gray-800 mb-2">
          جنسیت <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <select
            name="gender"
            value={formData.gender}
            onChange={handleChange}
            className="w-full appearance-none bg-white border border-gray-300 rounded-xl px-4 py-2 pr-10 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm text-gray-700"
          >
            <option value="" disabled>-- انتخاب جنسیت --</option>
            <option value="FEMALE">زن</option>
            <option value="MALE">مرد</option>
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-gray-500">
            <svg
              className="h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.08 1.04l-4.25 4.25a.75.75 0 01-1.08 0L5.25 8.27a.75.75 0 01-.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        </div>
      </div>


            {/* birth date */}
          <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-800 mb-2">
                تاریخ تولد
              </label>
              <div className="relative">
                <DatePicker
                  calendar={persian}
                  locale={persian_fa}
                  value={birthDate}
                  onChange={setBirthDate}
                  format="YYYY/MM/DD"
                  calendarPosition="bottom-right"
                  placeholder="روز / ماه / سال"
                  editable={false}
                  inputClass="w-full bg-white border border-gray-300 rounded-xl px-4 py-2 pr-10 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm text-gray-700"
                />
                <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-gray-500">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                </div>
              </div>
            </div>


            {/* submit */}
            <div className="col-span-1 text-center md:col-span-2 mt-4">
              <button
                type="submit"
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition"
              >
                {loading ? "در حال ارسال..." : "ثبت‌ نام"}
              </button>
            </div>
          </form>
        </div>

        {/* image section */}
        <div className="w-full md:w-1/4 bg-white p-5 rounded-xl shadow h-fit">
          <p className="font-semibold text-gray-700">تصویر شاخص</p>

          {imageUrl && (
            <div className="relative mt-3">
              <Image src={imageUrl} alt="عکس شخص" width={260} height={280} className="rounded-md w-full" />
              <button
                type="button"
                onClick={() => setImageUrl("")}
                
                className="absolute top-1 right-1 bg-red-600 text-white w-5 h-5 text-sm font-bold flex items-center justify-center hover:bg-red-700 shadow"
                title="حذف تصویر"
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
