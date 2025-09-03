"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";

export default function AuthPage() {
  const router = useRouter();
  const pathname = usePathname();
  const { refreshUser } = useAuth();

  // حالت login/signup بر اساس URL اولیه
  const [isLogin, setIsLogin] = useState(true);

  useEffect(() => {
    if (pathname === "/signup") setIsLogin(false);
    else setIsLogin(true);
  }, [pathname]);

  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [signupData, setSignupData] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLoginChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLoginData({ ...loginData, [e.target.name]: e.target.value });
  };

  const handleSignupChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSignupData({ ...signupData, [e.target.name]: e.target.value });
  };

  const loginUser = async (data: { email: string; password: string }) => {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      credentials: "include",
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || "Login failed");
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      await loginUser(loginData);
      await refreshUser();
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "خطا در ورود");
    } finally { setLoading(false); }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signupData),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Signup failed");

      await loginUser({ email: signupData.email, password: signupData.password });
      await refreshUser();
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "خطا در ثبت نام");
    } finally { setLoading(false); }
  };

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-gray-100 font-sans overflow-hidden">
      <div className="relative w-full max-w-4xl h-[500px] bg-white shadow-xl rounded-xl overflow-hidden flex">

        {/* Signup */}
        <div className="w-1/2 h-full flex items-center justify-center p-10">
          {!isLogin && (
            <div className="w-full">
              <h2 className="text-2xl font-bold text-gray-600 mb-4">ساخت حساب کاربری </h2>
              {error && <div className="bg-red-100 text-red-600 px-4 py-2 rounded mb-4 text-sm">{error}</div>}
              <form onSubmit={handleSignupSubmit} className="space-y-4">
                <input name="name"  placeholder="نام و نام خانوادگی" value={signupData.name} onChange={handleSignupChange} required className="w-full border rounded px-3 py-2"/>
                <input     name="email"  placeholder="ایمیل" value={signupData.email} onChange={handleSignupChange} required className="w-full border rounded px-3 py-2"/>
                <input     name="password"  type="password" placeholder="رمز عبور" value={signupData.password} onChange={handleSignupChange} required className="w-full border rounded px-3 py-2"/>
                <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2 rounded-full">
                  {loading ? "در حال ثبت نام..." : "ثبت نام "}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Login */}
        <div className="w-1/2 h-full flex items-center justify-center p-10">
          {isLogin && (
            <div className="w-full">
              <h2 className="text-2xl font-bold text-gray-600 mb-4 p-4">ورود به حساب کاربری</h2>
              {error && <div className="bg-red-100 text-red-600 px-4 py-2 rounded mb-4 text-sm">{error}</div>}
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <input    name="email"  placeholder="ایمیل" value={loginData.email} onChange={handleLoginChange} required className="w-full border rounded px-3 py-2"/>
                <input     name="password"  type="password" placeholder="رمز عبور" value={loginData.password} onChange={handleLoginChange} required className="w-full border rounded px-3 py-2"/>
                <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2 rounded-full">
                  {loading ? "در حال ورود..." : "ورود "}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* پنل سبز متحرک */}
     <motion.div
  initial={false}
  animate={{ x: isLogin ? "100%" : "0%" }}
  transition={{ duration: 0.8, ease: "easeInOut" }} // سرعت متوسط و smooth
  className="absolute top-0 left-0 w-1/2 h-full bg-blue-600 text-white flex flex-col items-center justify-center p-10 pointer-events-none"
>
  <h2 className="text-2xl font-bold mb-4">{isLogin ? "خوش آمدید!" : "سلام، دوست من!"}
</h2>
  <p className="text-center mb-6 text-sm opacity-90">{isLogin ? "با اطلاعات خود وارد شوید" : "اطلاعات خود را وارد کنید تا شروع کنید"}
</p>
  <button
    onClick={() => setIsLogin(!isLogin)}
    className="px-6 py-2 border border-white rounded-full hover:bg-white hover:text-blue-500 pointer-events-auto"
  >
    {isLogin ? "SIGN UP" : "SIGN IN"}
  </button>
</motion.div>


      </div>
    </div>
  );
}
