"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminLayout from "@/layout/AdminLayout";

interface Role {
  id: string;
  name: string;
}

export default function RegisterForm() {
  const router = useRouter();
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [emailError, setEmailError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const res = await fetch("http://localhost:3000/api/graphql", {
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
        setRoles(result.data?.roles || []);
      } catch (err) {
        console.error("خطا در دریافت نقش‌ها:", err);
      }
    };

    fetchRoles();
  }, []);

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (e.target.name === "email") {
      setEmailError(validateEmail(e.target.value) ? "" : "ایمیل معتبر نیست");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.password || !selectedRoleId) {
      alert("❌ لطفاً همه فیلدها را پر کنید");
      return;
    }

    if (!validateEmail(formData.email)) {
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
              name: formData.name,
              email: formData.email,
              password: formData.password,
              role: { connect: { id: selectedRoleId } },
            },
          },
        }),
      });

      const result = await res.json();
      if (result.errors) {
        alert(`❌ خطا: ${result.errors[0]?.message || "ثبت‌نام ناموفق بود"}`);
      } else {
        alert("✅ ثبت‌نام با موفقیت انجام شد");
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
      <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4">
        <div className="w-full max-w-md bg-white shadow-lg rounded-xl p-6">
          <h2 className="text-2xl font-bold mb-6 text-center text-blue-700">ثبت‌نام کاربر جدید</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">نام</label>
              <input
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">ایمیل</label>
              <input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className={`w-full p-2 border rounded ${
                  emailError ? "border-red-500" : ""
                } focus:outline-none focus:ring-2 focus:ring-blue-500`}
              />
              {emailError && <p className="text-red-600 text-sm mt-1">{emailError}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">رمز عبور</label>
              <input
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">نقش</label>
              <select
                value={selectedRoleId}
                onChange={(e) => setSelectedRoleId(e.target.value)}
                className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- انتخاب نقش --</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 px-4 bg-blue-600 text-white font-semibold rounded hover:bg-blue-700 transition"
            >
              {loading ? "در حال ارسال..." : "ثبت‌نام"}
            </button>
          </form>
        </div>
      </div>
    </AdminLayout>
  );
}
