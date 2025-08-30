'use client';
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

export default function SignUpPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    imageUrl: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const clipCollapsed = "polygon(0% 0%, 50% 0%, 50% 100%, 0% 100%)";   // سمت چپ سفید
  const clipExpanded = "polygon(50% 0%, 100% 0%, 100% 100%, 50% 100%)"; // سمت راست سفید

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setSuccess("");
    if (!formData.name || !formData.email || !formData.password) {
      setError("لطفاً همه فیلد ها را پر کنید."); return;
    }
    if (!/\S+@\S+\.\S+/.test(formData.email)) {
      setError("ایمیل معتبر نیست."); return;
    }
    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message || "خطایی رخ داد."); return; }
      setSuccess("ثبت نام با موفقیت انجام شد!");
      setFormData({ name: "", email: "", password: "", imageUrl: "" });
      setTimeout(() => router.push("/dashboard"), 1500);
    } catch {
      setError("خطایی رخ داد. دوباره تلاش کنید.");
    }
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden font-sans">
      {/* بک‌گراند آبی */}
      <div className="absolute inset-0 bg-blue-100" />

      {/* لایه سفید متحرک */}
      <motion.div
        className="absolute inset-0"
        style={{ background: "#fff", zIndex: 5 }}
        animate={{ clipPath: clipCollapsed }} // سمت چپ سفید ثابت
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* کانتینر دو بخشی */}
      <div className="relative z-20 flex h-full">

        {/* سمت چپ سفید با دکمه ورود */}
        <div className="flex-1 flex flex-col items-center justify-center bg-blue-200">
          <h2 className="text-2xl font-bold mb-6 ">قبلاً ثبت‌ نام کرده‌اید؟</h2>
          <button
            onClick={() => router.push('/login')}
            className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg shadow hover:bg-blue-700 transition"
          >
            وارد شوید
          </button>
        </div>

        {/* سمت راست فرم روی بک‌گراند آبی */}
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
            <div className="mb-8 text-center">
              <h2 className="text-xl font-semibold mt-2">ساخت حساب کاربری</h2>
              <p className="text-gray-600">برای شروع، ثبت‌ نام کنید</p>
            </div>

            {error && <div className="bg-red-100 text-red-600 px-4 py-2 rounded mb-4 text-sm">{error}</div>}
            {success && <div className="bg-green-100 text-green-600 px-4 py-2 rounded mb-4 text-sm">{success}</div>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <input name="name" type="text" placeholder="نام و نام خانوادگی" value={formData.name} onChange={handleChange}
                className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <input name="email" type="email" placeholder="ایمیل" value={formData.email} onChange={handleChange}
                className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <input name="password" type="password" placeholder="رمز عبور" value={formData.password} onChange={handleChange}
                className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition">
                ثبت نام
              </button>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
}
