'use client';
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { motion } from "framer-motion";

export default function AuthPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [activeForm, setActiveForm] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [formData, setFormData] = useState({ name: "", email: "", password: "", imageUrl: "" });
  const [signupError, setSignupError] = useState("");
  const [success, setSuccess] = useState("");

  const clipCollapsed = "polygon(0% 0%, 50% 0%, 50% 100%, 0% 100%)";   // سمت چپ باز
  const clipExpanded = "polygon(50% 0%, 100% 0%, 100% 100%, 50% 100%)"; // سمت راست باز

  // ==== Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoading(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLoginError(json.message || "ورود ناموفق بود");
        setLoading(false);
        return;
      }
      await refreshUser();
      router.push("/dashboard");
    } catch {
      setLoginError("خطا در ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  };

  // ==== Signup
  const handleSignupChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };
  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError("");
    setSuccess("");
    if (!formData.name || !formData.email || !formData.password) {
      setSignupError("لطفاً همه فیلد ها را پر کنید.");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(formData.email)) {
      setSignupError("ایمیل معتبر نیست.");
      return;
    }
    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) {
        setSignupError(data.message || "خطایی رخ داد. دوباره تلاش کنید.");
        return;
      }
      setSuccess("ثبت نام با موفقیت انجام شد!");
      setFormData({ name: "", email: "", password: "", imageUrl: "" });
      setTimeout(() => router.push("/dashboard"), 1500);
    } catch {
      setSignupError("خطایی رخ داد. دوباره تلاش کنید.");
    }
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden font-sans">
      {/* پس‌زمینه آبی */}
      <div className="absolute inset-0 bg-blue-200" />

      {/* لایه سفید متحرک */}
      <motion.div
        className="absolute inset-0"
        style={{ background: "#fff", zIndex: 5 }}
        animate={{ clipPath: activeForm === 'signup' ? clipExpanded : clipCollapsed }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* کانتینر دوتکه */}
      <div className="relative z-20 flex h-full">
        
        {/* سمت چپ (فرم لاگین / ثبت‌نام) */}
        <div className="flex-1 flex items-center justify-center">
          {activeForm === 'login' ? (
            <div className="w-full max-w-md bg-white  rounded-2xl shadow-lg p-8">
              <p className="text-gray-600 text-center mb-4">ورود به حساب کاربری</p>
              {loginError && <div className="bg-red-100 text-red-600 px-4 py-2 rounded mb-4 text-sm">{loginError}</div>}
              <form onSubmit={handleLogin} className="space-y-4">
                <input type="email" placeholder="ایمیل" value={email} onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" required />
                <input type="password" placeholder="رمز عبور" value={password} onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" required />
                <div className="text-right">
                  <button type="button" onClick={() => router.push('/forgot-password')}
                    className="text-xs text-blue-600 hover:underline">فراموشی رمز عبور؟</button>
                </div>
                <button type="submit" disabled={loading}
                  className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition disabled:opacity-50">
                  {loading ? 'در حال ورود...' : 'ورود'}
                </button>
              </form>
            </div>
          ) : (
            <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
              <h2 className="text-xl font-semibold mb-2 text-center">ساخت حساب کاربری</h2>
              <p className="text-gray-600 text-center mb-4">برای شروع، ثبت‌ نام کنید</p>
              {signupError && <div className="bg-red-100 text-red-600 px-4 py-2 rounded mb-4 text-sm">{signupError}</div>}
              {success && <div className="bg-green-100 text-green-600 px-4 py-2 rounded mb-4 text-sm">{success}</div>}
              <form onSubmit={handleSignupSubmit} className="space-y-4">
                <input name="name" type="text" placeholder="نام و نام خانوادگی" value={formData.name} onChange={handleSignupChange}
                  className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <input name="email" type="email" placeholder="ایمیل" value={formData.email} onChange={handleSignupChange}
                  className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <input name="password" type="password" placeholder="رمز عبور" value={formData.password} onChange={handleSignupChange}
                  className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition">
                  ثبت نام
                </button>
              </form>
           
            </div>
          )}
        </div>

        {/* سمت راست (بک آبی + دکمه تغییر فرم) */}
    {/* سمت راست (بک آبی + دکمه تغییر فرم) */}
<div className="flex-1 flex flex-col items-center justify-center text-black">
  <h2 className="text-2xl font-bold mb-6">MAMAD PANEL</h2>
  {activeForm === 'login' ? (
    <button
      onClick={() => router.push('/signup')} // تغییر مسیر به /signup
      className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg shadow hover:bg-blue-700 transition"
    >
      حساب کاربری ندارید؟ ثبت نام کنید
    </button>
  ) : (
    <button
      onClick={() => router.push('/login')} // تغییر مسیر به /login
      className="px-6 py-3 bg-white text-blue-600 font-medium rounded-lg shadow hover:bg-gray-100 transition"
    >
      وارد شوید
    </button>
  )}
</div>

      </div>
    </div>
  );
}
