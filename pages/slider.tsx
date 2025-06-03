"use client";

import { useState } from "react";
import { GraphQLClient, gql } from "graphql-request";
import AdminLayout from "../layout/AdminLayout";
import ComponentCard from "../components/common/ComponentCard";

const endpoint = "http://localhost:3000/api/graphql";

const ADD_SLIDE_MUTATION = gql`
  mutation AddSlider($data: SliderCreateInput!) {
    createSlider(data: $data) {
      id
      title
      imageUrl
      link
      priority
    }
  }
`;

const UPDATE_PRIORITY_MUTATION = gql`
  mutation UpdateSliderPriority($id: ID!, $data: SliderUpdateInput!) {
    updateSlider(where: { id: $id }, data: $data) {
      id
      priority
    }
  }
`;

type Slider = {
  id: string;
  title: string;
  imageUrl: string;
  link?: string;
  priority?: number;
};

type AddSliderResponse = {
  createSlider: Slider;
};

export default function AddSliderPage() {
  const [imageUrl, setImageUrl] = useState("");
  const [formData, setFormData] = useState({
    title: "",
    link: "",
    priority: 1,
    imageUrl: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [savedSlides, setSavedSlides] = useState<Slider[]>([]);

  const client = new GraphQLClient(endpoint);

  const handlePriorityChange = async (id: string, newPriority: number) => {
    try {
      // بفرست به سرور
      await client.request(UPDATE_PRIORITY_MUTATION, {
        id,
        data: { priority: newPriority },
      });

      // لوکالی آپدیت کن و بعد مرتب کن
      const updated = savedSlides.map((slide) =>
        slide.id === id ? { ...slide, priority: newPriority } : slide
      );
      updated.sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
      setSavedSlides(updated);
    } catch (err: any) {
      setMessage(`❌ خطا در ذخیره اولویت: ${err.message}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!imageUrl) {
      setMessage("لطفاً یک تصویر آپلود کنید.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const res = await client.request<AddSliderResponse>(ADD_SLIDE_MUTATION, {
        data: {
          title: formData.title,
          link: formData.link,
          priority: formData.priority,
          imageUrl,
        },
      });

      setMessage(`✅ اسلاید "${res.createSlider.title}" با موفقیت اضافه شد.`);

      const updated = [...savedSlides, res.createSlider];
      updated.sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
      setSavedSlides(updated);

      setFormData({ title: "", link: "", priority: 1, imageUrl: "" });
      setImageUrl("");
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
              placeholder="آدرس سایت"
              className="w-full border p-2 rounded"
              value={formData.link}
              onChange={(e) =>
                setFormData({ ...formData, link: e.target.value })
              }
            />

            <input
              type="number"
              placeholder="اولویت نمایش"
              className="w-full border p-2 rounded"
              value={formData.priority}
              onChange={(e) =>
                setFormData({ ...formData, priority: +e.target.value })
              }
              min={1}
              required
            />

            {/* آپلود عکس */}
            <div>
              <input
                id="thumbnailUpload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const fd = new FormData();
                  fd.append("image", file);
                  const res = await fetch("/api/upload", {
                    method: "POST",
                    body: fd,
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

          {savedSlides.length > 0 && (
            <div className="mt-8">
              <h3 className="text-xl font-semibold mb-4">اسلاید های ذخیره‌ شده</h3>
              <div className="space-y-4">
                {savedSlides.map((slide) => (
                  <div
                    key={slide.id}
                    className="border rounded p-4 flex items-center space-x-4 rtl"
                  >
                    <img
                      src={slide.imageUrl}
                      alt={slide.title}
                      className="w-24 h-16 object-cover rounded"
                    />
                    <div className="flex flex-col flex-grow">
                      <h4 className="font-bold">{slide.title}</h4>
                      <p className="text-sm text-gray-600">
                        لینک: {slide.link || "-"}
                      </p>
                    </div>
                    <div>
                      <label
                        htmlFor={`priority-${slide.id}`}
                        className="block text-sm font-medium text-gray-700"
                      >
                        اولویت
                      </label>
                      <input
                        id={`priority-${slide.id}`}
                        type="number"
                        min={1}
                        value={slide.priority || 1}
                        onChange={(e) =>
                          handlePriorityChange(slide.id, +e.target.value)
                        }
                        className="w-20 border p-1 rounded"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ComponentCard>
      </div>
    </AdminLayout>
  );
}
