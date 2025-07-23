"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formData.name || !formData.email || !formData.password) {
      setError("لطفاً همه فیلدها را پر کنید.");
      return;
    }

    if (!/\S+@\S+\.\S+/.test(formData.email)) {
      setError("ایمیل معتبر نیست.");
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
        setError(data.message || "خطایی رخ داد. دوباره تلاش کنید.");
        return;
      }

      setSuccess("ثبت نام با موفقیت انجام شد!");
      setFormData({ name: "", email: "", password: "",imageUrl: ""  });

      setTimeout(() => {
        router.push("/dashboard");
      }, 1500);

    } catch (err) {
      setError("خطایی رخ داد. دوباره تلاش کنید.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white shadow-md rounded-lg max-w-sm w-full p-6">
        <h2 className="text-2xl font-bold mb-4 text-center">ثبت نام</h2>

        {error && <p className="text-red-500 text-sm mb-2">{error}</p>}
        {success && <p className="text-green-500 text-sm mb-2">{success}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium">
              نام و نام خانوادگی
            </label>
            <input
              id="name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              className="mt-1 block w-full border rounded-md px-3 py-2 text-sm focus:ring focus:ring-blue-300 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium">
              ایمیل
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              className="mt-1 block w-full border rounded-md px-3 py-2 text-sm focus:ring focus:ring-blue-300 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium">
              رمز عبور
            </label>
            <input
              id="password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              className="mt-1 block w-full border rounded-md px-3 py-2 text-sm focus:ring focus:ring-blue-300 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 text-white rounded-md py-2 text-sm font-medium hover:bg-blue-700"
          >
            ثبت نام
          </button>
        </form>

        <p className="mt-4 text-xs text-center">
          قبلاً ثبت‌ نام کرده‌اید؟{" "}
          <a href="/login" className="text-blue-600 hover:underline">
            وارد شوید
          </a>
        </p>
      </div>
    </div>
  );
}
