"use client";

import React, { useState, useEffect } from "react";
import AdminLayout from "@/layout/AdminLayout";
import { useParams, useRouter } from "next/navigation"; // ✅ بجای next/router
import Label from "@/components/form/Label";
import ComponentCard from "@/components/common/ComponentCard";
import TiptapEditor from "@/components/form/editor";
import ImageSelector from "@/components/uppy/imageselector";
import Image from "next/image";

type AttributeState = {
  name: string;
  values: string[];
};

type SelectedImage = { id: string; url: string };

const LoadingSpinner = () => (
  <svg
    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    ></circle>
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    ></path>
  </svg>
);

export default function EditProductCategory() {
  const params = useParams();   // ✅ گرفتن پارامتر از URL
  const router = useRouter();
  const id = params?.id as string;

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [attributes, setAttributes] = useState<AttributeState[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState("");
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  const [selectingGallery, setSelectingGallery] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newAttributeName, setNewAttributeName] = useState("");
  const [newAttributeValues, setNewAttributeValues] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // fetch folders
  useEffect(() => {
    fetch("/api/folders")
      .then((res) => res.json())
      .then((data) => {
        setFolders(data.folders ?? []);
        setSelectedFolder(data.folders?.[0] ?? "");
      });
  }, []);

  // fetch category from API
  useEffect(() => {
    if (!id) return;

    setLoading(true);
    setError(null);

    fetch(`/api/product-test/categories/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Category not found");
        return res.json();
      })
      .then((data) => {
        console.log("API response:", data);

        const cat = data.category ?? data;

        setTitle(cat.title || "");
        setSlug(cat.slug || "");
        setSeoTitle(cat.seoTitle || "");
        setSeoDescription(cat.seoDescription || "");
        setDescription(cat.description || "");
        setContent(cat.content || "");
        setImageUrl(cat.imageUrl || "");
        setGalleryUrls(cat.galleryUrls || []);
        setAttributes(cat.attributes || []);
      })
      .catch((err) => {
        console.error("Fetch error:", err);
        setError("Category not found.");
      })
      .finally(() => setLoading(false));
  }, [id]);
  const handleConfirm = (selected: SelectedImage[]) => {
    if (selectingGallery) {
      setGalleryUrls(Array.from(new Set(selected.map((img) => img.url))));
    } else {
      if (selected.length > 0) setImageUrl(selected[0].url);
    }
    setIsModalOpen(false);
  };

  const handleAddAttribute = () => {
    if (!newAttributeName.trim()) return setError("Attribute name cannot be empty.");
    if (attributes.some((a) => a.name.toLowerCase() === newAttributeName.trim().toLowerCase()))
      return setError("This attribute name already exists.");
    setAttributes([...attributes, { name: newAttributeName.trim(), values: [] }]);
    setNewAttributeName("");
  };

  const handleRemoveAttribute = (index: number) => {
    setAttributes(attributes.filter((_, i) => i !== index));
  };

  const handleAddValue = (attrIndex: number) => {
    const value = newAttributeValues[attrIndex]?.trim();
    if (!value) return setError("Value cannot be empty.");

    const updated = [...attributes];
    if (updated[attrIndex].values.includes(value)) return setError("This value already exists.");
    updated[attrIndex].values.push(value);
    setAttributes(updated);
    setNewAttributeValues({ ...newAttributeValues, [attrIndex]: "" });
  };

  const handleRemoveValue = (attrIndex: number, valueIndex: number) => {
    const updated = [...attributes];
    updated[attrIndex].values = updated[attrIndex].values.filter((_, i) => i !== valueIndex);
    setAttributes(updated);
  };

  const handleSubmit = async () => {
    if (!title.trim()) return setError("Category title is required.");
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch(`/api/product-test/categories/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, slug, seoTitle, seoDescription, description, content, imageUrl, galleryUrls, attributes }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Failed to update the category.");

      setMessage("Category updated successfully! Redirecting...");
      setTimeout(() => router.push("/product-category"), 2000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "An unknown error occurred.");
    } finally {
      setLoading(false);
    }
  };

  if (loading && !title) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-96">
          <LoadingSpinner />
        </div>
      </AdminLayout>
    );
  }
  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6 p-6">
        <div className="w-full md:w-3/4 space-y-6">
          <ComponentCard title="ویرایش دسته بندی محصول">
            {error && (
              <div className="bg-red-100 text-red-700 p-2 rounded mb-4">{error}</div>
            )}
            {message && (
              <div className="bg-green-100 text-green-700 p-2 rounded mb-4">{message}</div>
            )}
            <div>
              <Label className="font-bold text-md">عنوان</Label>
              <input
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                type="text"
                placeholder="عنوان"
                className="w-full rounded-md border border-gray-300 p-2"
              />
            </div>
            <div>
              <Label className="font-bold text-md">آدرس صفحه</Label>
              <input
                name="slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                type="text"
                placeholder="آدرس صفحه"
                className="w-full rounded-md border border-gray-300 p-2"
              />
            </div>
            <div>
              <Label className="font-bold text-md">عنوان سئو</Label>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="عنوان سئو"
                className="w-full rounded-md border border-gray-300 p-2"
              />
            </div>
            <div>
              <Label className="font-bold text-md">توضیحات</Label>
              <textarea
                placeholder="توضیحات پست"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              ></textarea>
            </div>
            <div>
              <Label className="font-bold text-md">توضیحات سئو</Label>
              <textarea
                placeholder="توضیحات سئو"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                className="h-11 w-full rounded-lg border appearance-none px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              ></textarea>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-4">
              <p className="text-lg font-semibold text-gray-800">شناسه و ویژگی</p>
              {attributes.map((attr, attrIndex) => (
                <div
                  key={attrIndex}
                  className="p-4 rounded-lg bg-gray-50/70 border border-gray-200 space-y-4"
                >
                  <div className="flex justify-between items-center">
                    <strong className="font-semibold text-gray-800">{attr.name}</strong>
                    <button
                      onClick={() => handleRemoveAttribute(attrIndex)}
                      className="text-gray-400 hover:text-red-600 p-1 rounded-full hover:bg-red-50 transition-colors"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {attr.values.map((val, valIndex) => (
                      <div
                        key={valIndex}
                        className="bg-blue-100 text-blue-800 text-sm font-medium px-3 py-1 rounded-full flex items-center gap-2"
                      >
                        {val}
                        <button
                          onClick={() => handleRemoveValue(attrIndex, valIndex)}
                          className="text-blue-500 hover:text-blue-800 hover:bg-blue-200 rounded-full"
                        >
                          <svg
                            className="w-3 h-3"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={3}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      placeholder="Add new value"
                      value={newAttributeValues[attrIndex] || ''}
                      onChange={(e) =>
                        setNewAttributeValues((p) => ({
                          ...p,
                          [attrIndex]: e.target.value,
                        }))
                      }
                      className="w-full flex-grow border border-gray-300 rounded-md px-3 py-1 text-sm focus:ring-[1px] focus:ring-green-500 focus:border-green-500"
                    />
                    <button
                      onClick={() => handleAddValue(attrIndex)}
                      className="px-3 py-1 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
              <div className="flex w-full items-center gap-2 pt-4 border-t border-gray-100">
                <input
                  placeholder="New attribute name (e.g., Color, Size)"
                  value={newAttributeName}
                  onChange={(e) => setNewAttributeName(e.target.value)}
                  className="flex-grow border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={handleAddAttribute}
                  className="px-5 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
                >
                  افزودن شناسه
                </button>
              </div>
            </div>

            <Label>
              <div className="mt-6">
                <label className="block font-bold text-md mb-1">محتوا</label>
                <TiptapEditor value={content} onChange={setContent} />
              </div>
            </Label>
          </ComponentCard>
        </div>

        <div className="w-full md:w-1/4">
          
              <div className="bg-gray-50 rounded-2xl p-4 border shadow-sm space-y-4 text-center">
                <h2 className="text-xl font-semibold text-gray-700">تصویر شاخص</h2>

                {imageUrl ? (
                  <Image
                    src={imageUrl}
                    width={320}
                    height={340}
                    alt="تصویر شاخص"
                    className="w-full h-auto rounded-xl border object-contain"
                  />
                ) : (
                  <div className="w-full h-[200px] bg-white border rounded-xl flex items-center justify-center text-gray-400">
                    تصویری انتخاب نشده
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setSelectingGallery(false);
                    setSelectedImages(imageUrl ? [{ id: imageUrl, url: imageUrl }] : []);
                    setIsModalOpen(true);
                  }}
                  className="w-full bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg py-2 transition-all"
                >
                  انتخاب تصویر شاخص
                </button>
            </div>
            
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full flex items-center justify-center px-5 py-3 bg-blue-600 text-white  rounded-lg hover:bg-blue-300 hover:text-gray-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? <LoadingSpinner /> : 'ذخیره تغییرات'}
            </button>
          </div>
        </div>
         {isModalOpen && (
                  <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4">
                    <div className="bg-white p-4 rounded-2xl shadow-xl w-full max-w-6xl h-[90vh] overflow-hidden relative flex flex-col">
                      <div className="flex-shrink-0 flex justify-between items-center p-2 border-b">
                        <h3 className="text-lg font-semibold">
                          {selectingGallery ? 'انتخاب تصاویر گالری' : 'انتخاب تصویر شاخص'}
                        </h3>
                        <button onClick={() => setIsModalOpen(false)} className="text-red-600 hover:bg-red-100 p-2 rounded-full">
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                      <div className="flex-grow overflow-y-auto">
                        <ImageSelector
                          folders={folders}
                          selectedFolder={selectedFolder}
                          setSelectedFolder={setSelectedFolder}
                          selectedImages={selectedImages}
                          setSelectedImages={setSelectedImages}
                          setIsModalOpen={setIsModalOpen}
                          multiple={selectingGallery}
                          onConfirm={handleConfirm}
                        />
                      </div>
                    </div>
                  </div>
                )}
        </div>
    </AdminLayout>
  );
}
