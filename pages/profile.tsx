"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "" });
  const [emailError, setEmailError] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("loggedInUser");
    if (!saved) {
      router.push("/login");
      return;
    }
    const user = JSON.parse(saved);
    setFormData({ name: user.name || "", email: user.email || "" });
  }, [router]);

  const validateEmail = (email: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (name === "email") {
      setEmailError(validateEmail(value) ? "" : "ایمیل معتبر نیست");
    }
  };

  const handleSave = async () => {
    if (!formData.name.trim() || !formData.email.trim()) {
      alert("لطفاً تمام فیلدها را پر کنید.");
      return;
    }
    if (!validateEmail(formData.email)) {
      setEmailError("ایمیل معتبر نیست");
      return;
    }

    setLoading(true);
    try {
      // اگر نیاز دارید به سرور درخواست بفرستید اینجا بفرستید.
      // مثلاً:
      // await fetch('/api/update-profile', { method: 'POST', body: JSON.stringify(formData), headers: { 'Content-Type': 'application/json' }});

      localStorage.setItem("loggedInUser", JSON.stringify(formData));
      alert("✅ پروفایل با موفقیت ذخیره شد");
      router.push("/dashboard");
    } catch (error) {
      alert("❌ خطا در ذخیره پروفایل");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <div className="bg-white p-8 rounded shadow-md w-full max-w-md">
        <h2 className="text-xl font-bold mb-6">ویرایش پروفایل</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm mb-1">نام</label>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">ایمیل</label>
            <input
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              className={`w-full border rounded px-3 py-2 ${
                emailError ? "border-red-500" : "border-gray-300"
              }`}
            />
            {emailError && (
              <p className="text-red-500 text-sm mt-1">{emailError}</p>
            )}
          </div>

          <button
            onClick={handleSave}
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition disabled:opacity-50"
          >
            {loading ? "در حال ذخیره..." : "ذخیره تغییرات"}
          </button>
        </div>
      </div>
    </div>
  );
}
