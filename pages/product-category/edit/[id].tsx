"use client";

import React, { useState, useEffect } from "react";
import AdminLayout from "@/layout/AdminLayout";
import { useRouter } from "next/router";
import Label from "@/components/form/Label";
import ComponentCard from "@/components/common/ComponentCard";
import TiptapEditor from "@/components/form/editor";
import ImageSelector from "@/components/uppy/imageselector";
import Image from "next/image";
import Input from "@/components/form/input/InputField";
import {
  FaPlus,
  FaTrash,
  FaImage,
  FaSave,
  FaTag,
  FaList,
  FaFileAlt,
} from "react-icons/fa";

type AttributeState = {
  name: string;
  values: string[];
};

type SelectedMedia = {
  id: string;
  url: string;
  type: "image" | "video";
};

export default function EditProductCategory() {
  const router = useRouter();
  const { id } = router.query;

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [attributes, setAttributes] = useState<AttributeState[]>([]);
  const [newAttributeName, setNewAttributeName] = useState("");
  const [newAttributeValues, setNewAttributeValues] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Media modal state
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState('');
  const [selectedImages, setSelectedImages] = useState<SelectedMedia[]>([]);

  // Fetch folders
  useEffect(() => {
    fetch("/api/folders")
      .then((res) => res.json())
      .then((data) => {
        setFolders(data.folders ?? []);
        setSelectedFolder(data.folders?.[0] ?? "");
      });
  }, []);

  // Fetch category data
  useEffect(() => {
    if (!id || typeof id !== "string") return;

    setLoading(true);
    fetch(`/api/product-test/category/${id}`)
      .then((res) => res.json())
      .then((data) => {
        const cat = data.category;
        if (!cat) setError("دسته‌بندی یافت نشد.");
        else {
          setTitle(cat.title || "");
          setSlug(cat.slug || "");
          setSeoTitle(cat.seoTitle || "");
          setSeoDescription(cat.seoDescription || "");
          setDescription(cat.description || "");
          setContent(cat.content || "");
          setImageUrl(cat.imageUrl || "");
          setGalleryUrls(cat.galleryUrls || []);
          // normalize attributes to have string[] values
          const normalizedAttributes: AttributeState[] = (cat.attributes || []).map(
            (attr: any) => ({
              name: attr.name,
              values: attr.values?.map((v: any) =>
                typeof v === "string" ? v : v.value
              ) || [],
            })
          );
          setAttributes(normalizedAttributes);
        }
      })
      .catch(() => setError("خطا در دریافت اطلاعات دسته‌بندی."))
      .finally(() => setLoading(false));
  }, [id]);

  // Media handler
  const handleMediaConfirm = (selected: SelectedMedia[]) => {
    if (selected.length > 0) {
      setImageUrl(selected[0].url);
    }
    setIsMediaModalOpen(false);
  };

  const openMediaModal = () => {
    setSelectedImages(imageUrl ? [{ id: imageUrl, url: imageUrl, type: "image" }] : []);
    setIsMediaModalOpen(true);
  };

  // Attribute handlers
  const handleAddAttribute = () => {
    if (!newAttributeName.trim()) return setError("نام ویژگی نمی‌تواند خالی باشد.");
    if (attributes.some(a => a.name.toLowerCase() === newAttributeName.trim().toLowerCase()))
      return setError("این نام ویژگی قبلاً وجود دارد.");

    setAttributes([...attributes, { name: newAttributeName.trim(), values: [] }]);
    setNewAttributeName("");
  };

  const handleRemoveAttribute = (index: number) => {
    setAttributes(attributes.filter((_, i) => i !== index));
  };

  const handleAddValue = (attrIndex: number) => {
    const value = newAttributeValues[attrIndex]?.trim();
    if (!value) return setError("مقدار نمی‌تواند خالی باشد.");

    const updated = [...attributes];
    if (updated[attrIndex].values.includes(value)) return setError("این مقدار قبلاً وجود دارد.");

    updated[attrIndex].values.push(value);
    setAttributes(updated);
    setNewAttributeValues({ ...newAttributeValues, [attrIndex]: "" });
  };

  const handleRemoveValue = (attrIndex: number, valueIndex: number) => {
    const updated = [...attributes];
    updated[attrIndex].values.splice(valueIndex, 1);
    setAttributes(updated);
  };

  // Submit form
  const handleSubmit = async () => {
    if (!title.trim()) return setError("عنوان دسته‌بندی الزامی است.");
    if (!id || typeof id !== "string") return setError("شناسه دسته‌بندی موجود نیست.");

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch(`/api/product-test/category/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug,
          seoTitle,
          seoDescription,
          description,
          content,
          imageUrl,
          galleryUrls,
          attributes: attributes.map(a => ({ name: a.name, values: a.values })),
        }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "بروزرسانی دسته‌بندی ناموفق بود.");

      setMessage("✅ دسته‌بندی با موفقیت بروزرسانی شد! در حال انتقال...");
      setTimeout(() => router.push("/product-category"), 2000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطای ناشناخته‌ای رخ داده است.");
    } finally {
      setLoading(false);
    }
  };

  if (loading && !title) {
    return (
      <AdminLayout>
        <div className="min-h-screen bg-gray-50/30 flex items-center justify-center">
          <div className="flex flex-col items-center justify-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="text-gray-500">
              در حال بارگذاری اطلاعات دسته‌بندی...
            </span>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-50/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header Section */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  ویرایش دسته‌بندی محصول
                </h1>
                <p className="mt-2 text-sm text-gray-600">
                  ویرایش و مدیریت اطلاعات دسته‌بندی
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-6">
            {/* Main Content */}
            <div className="w-full lg:w-2/3 space-y-6">
              <ComponentCard title="اطلاعات اصلی دسته‌بندی">
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-2">
                        عنوان دسته‌بندی
                      </Label>
                      <input
                        name="title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        type="text"
                        placeholder="عنوان دسته‌بندی"
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                      />
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-2">
                        آدرس صفحه
                      </Label>
                      <input
                        name="slug"
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        type="text"
                        placeholder="آدرس صفحه"
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-2">
                        عنوان سئو
                      </Label>
                      <input
                        type="text"
                        value={seoTitle}
                        onChange={(e) => setSeoTitle(e.target.value)}
                        placeholder="عنوان سئو"
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <Label className="block text-sm font-medium text-gray-700 mb-2">
                      توضیحات کوتاه
                    </Label>
                    <textarea
                      placeholder="توضیحات کوتاه دسته‌بندی"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={3}
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    />
                  </div>

                  <div>
                    <Label className="block text-sm font-medium text-gray-700 mb-2">
                      توضیحات سئو
                    </Label>
                    <textarea
                      placeholder="توضیحات سئو دسته‌بندی"
                      value={seoDescription}
                      onChange={(e) => setSeoDescription(e.target.value)}
                      rows={3}
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    />
                  </div>
                </div>
              </ComponentCard>

              {/* Attributes Section */}
              <ComponentCard title="ویژگی‌ها و متغیرها">
                <div className="space-y-6">
                  {attributes.map((attr, attrIndex) => (
                    <div key={attrIndex} className="bg-gray-50 rounded-xl p-4 space-y-4 border border-gray-200">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <FaTag className="text-blue-500 text-sm" />
                          <strong className="font-semibold text-gray-800">{attr.name}</strong>
                        </div>
                        <button
                          onClick={() => handleRemoveAttribute(attrIndex)}
                          className="text-red-500 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 transition-colors"
                        >
                          <FaTrash className="text-sm" />
                        </button>
                      </div>
                      
                      <div className="flex flex-wrap gap-2">
                        {attr.values.map((val, valIndex) => (
                          <div
                            key={valIndex}
                            className="bg-blue-100 text-blue-800 text-sm font-medium px-3 py-2 rounded-full flex items-center gap-2"
                          >
                            {val}
                            <button
                              onClick={() => handleRemoveValue(attrIndex, valIndex)}
                              className="text-blue-500 hover:text-blue-800 hover:bg-blue-200 rounded-full p-1 transition-colors"
                            >
                              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        ))}
                      </div>
                      
                      <div className="flex items-center gap-2 pt-2">
                        <Input
                          placeholder="افزودن مقدار جدید"
                          value={newAttributeValues[attrIndex] || ""}
                          onChange={(e) =>
                            setNewAttributeValues((p) => ({
                              ...p,
                              [attrIndex]: e.target.value,
                            }))
                          }
                          className="flex-1"
                        />
                        <button
                          onClick={() => handleAddValue(attrIndex)}
                          className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors font-medium"
                        >
                          <FaPlus className="text-sm" />
                          افزودن
                        </button>
                      </div>
                    </div>
                  ))}
                  
                  <div className="flex items-center gap-2 pt-4 border-t border-gray-200">
                    <Input
                      placeholder="نام ویژگی جدید (مثلاً: رنگ، سایز)"
                      value={newAttributeName}
                      onChange={(e) => setNewAttributeName(e.target.value)}
                      className="flex-1"
                    />
                    <button
                      onClick={handleAddAttribute}
                      className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                    >
                      <FaPlus className="text-sm" />
                      افزودن ویژگی
                    </button>
                  </div>
                </div>
              </ComponentCard>

              {/* Content Editor */}
              <ComponentCard title="محتوا">
                <TiptapEditor value={content} onChange={setContent} />
              </ComponentCard>
            </div>

            {/* Sidebar */}
            <div className="w-full lg:w-1/3 space-y-6">
              {/* Image Selection Section */}
              <ComponentCard title="تصویر شاخص">
                <div className="space-y-4">
                  {imageUrl ? (
                    <div className="bg-white rounded-xl border border-gray-200 p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <FaImage className="text-blue-500 text-sm" />
                        <span className="text-sm font-medium text-gray-700">تصویر شاخص</span>
                      </div>
                      <div className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden">
                        <Image
                          src={imageUrl}
                          alt="تصویر شاخص دسته بندی"
                          fill
                          className="object-cover"
                          priority
                        />
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <p className="text-xs text-gray-500 truncate flex-1 mr-2">
                          {imageUrl.split("/").pop()}
                        </p>
                        <button
                          type="button"
                          onClick={() => setImageUrl("")}
                          className="text-red-500 hover:text-red-700 text-xs bg-red-50 px-2 py-1 rounded-lg transition-colors"
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 px-4 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50">
                      <FaImage className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-500 text-sm">تصویر شاخصی وجود ندارد</p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={openMediaModal}
                    className="w-full flex items-center justify-center gap-2 bg-blue-50 text-blue-700 px-4 py-3 rounded-xl hover:bg-blue-100 transition-colors font-medium"
                  >
                    <FaImage className="text-sm" />
                    {imageUrl ? 'تغییر تصویر شاخص' : 'انتخاب تصویر شاخص'}
                  </button>
                </div>
              </ComponentCard>

              {/* Save Button */}
              <ComponentCard title="ذخیره تغییرات">
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-xl shadow-sm hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FaSave className="text-sm" />
                  {loading ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                </button>
              </ComponentCard>
            </div>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="fixed top-24 right-6 w-80 z-50 space-y-3">
        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 shadow-lg animate-in fade-in-0 slide-in-from-right-10 duration-300">
            <p className="font-semibold text-sm">{error}</p>
          </div>
        )}
        {message && (
          <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-green-800 shadow-lg animate-in fade-in-0 slide-in-from-right-10 duration-300">
            <p className="font-semibold text-sm">{message}</p>
          </div>
        )}
      </div>

      {/* Media Selector Modal */}
      {isMediaModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-6xl h-[90vh] overflow-hidden flex flex-col">
            <div className="flex-shrink-0 flex justify-between items-center p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                انتخاب تصویر شاخص
              </h3>
              <button
                onClick={() => setIsMediaModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-grow overflow-hidden">
              <ImageSelector
                folders={folders}
                selectedFolder={selectedFolder}
                setSelectedFolder={setSelectedFolder}
                selectedImages={selectedImages}
                setSelectedImages={setSelectedImages}
                setIsModalOpen={setIsMediaModalOpen}
                multiple={false}
                onConfirm={handleMediaConfirm}
              />
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}