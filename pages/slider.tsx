"use client";

import { useRef, useState } from "react";
import { GraphQLClient, gql } from "graphql-request";
import AdminLayout from "../layout/AdminLayout";
import ComponentCard from "../components/common/ComponentCard";

const endpoint = "http://localhost:3000/api/graphql";

const ADD_SLIDE_MUTATION = gql`
  mutation AddSlider($data: SliderCreateInput!) {
    createSlider(data: $data) {
      id
      title
    }
  }
`;

type AddSliderResponse = {
  createSlider: {
    id: string;
    title: string;
  };
};

export default function AddSliderPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ✅ اینجا تعریف کن
  const [imageUrl, setImageUrl] = useState('');

  const [formData, setFormData] = useState({
    title: "",
    link: "",
    priority: 1,
    imageBase64: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!imageUrl) {
      setMessage("لطفاً یک تصویر آپلود کنید.");
      return;
    }

    setLoading(true);
    setMessage("");

    const client = new GraphQLClient(endpoint);

    try {
      const res = await client.request<AddSliderResponse>(ADD_SLIDE_MUTATION, {
        data: {
          title: formData.title,
          link: formData.link,
          priority: formData.priority,
          image: {
            upload: imageUrl,
          },
        },
      });

      setMessage(`✅ اسلاید "${res.createSlider.title}" با موفقیت اضافه شد.`);
      setFormData({ title: "", link: "", priority: 1, imageBase64: "" });
      setImageUrl('');
    } catch (error: any) {
      setMessage(`❌ خطا در افزودن اسلاید: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-xl mx-auto p-6">
        <ComponentCard title="">
          <h2 className="text-2xl font-bold mb-4">افزودن اسلاید جدید</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
             <input
            type="text"
            placeholder="عنوان اسلاید"
            className="w-full border p-2 rounded"
            value={formData.title}
            onChange={(e) =>
              setFormData({ ...formData, title: e.target.value })
            }
            required
          />

          <input
            type="text"
            placeholder="آدرس سایت (اختیاری)"
            className="w-full border p-2 rounded"
            value={formData.link}
            onChange={(e) =>
              setFormData({ ...formData, link: e.target.value })
            }
          />

          <input
            type="number"
            placeholder="اولویت نمایش (مثلاً 1)"
            className="w-full border p-2 rounded"
            value={formData.priority}
            onChange={(e) =>
              setFormData({ ...formData, priority: +e.target.value })
            }
            min={1}
            required
          />
            {/* سایر فیلدهای فرم */}

            {/* آپلود عکس */}
            <div style={{ marginBottom: '1rem' }}>
              <input
                id="thumbnailUpload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const formData = new FormData();
                  formData.append("image", file);
                  const res = await fetch("/api/upload", {
                    method: "POST",
                    body: formData,
                  });
                  const data = await res.json();
                  setImageUrl(data.url);
                }}
              />
              {imageUrl && (
                <div className="relative mt-3">
                  <img
                    src={imageUrl}
                    alt="پیش‌نمایش"
                    className="rounded-md w-full"
                  />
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
                onClick={() =>
                  document.getElementById("thumbnailUpload")?.click()
                }
                className="w-full py-2 mt-4 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                انتخاب تصویر
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 px-4 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              {loading ? "در حال ارسال..." : "افزودن اسلاید"}
            </button>
          </form>

          {message && <p className="mt-4">{message}</p>}
        </ComponentCard>
      </div>
    </AdminLayout>
  );
}
