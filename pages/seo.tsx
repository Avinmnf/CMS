<<<<<<< HEAD
'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/layout/AdminLayout';
import Image from 'next/image';
=======
"use client";
>>>>>>> ab152780fcc9c49d50999eab7bb1eea6617ce341

import { useEffect, useState } from "react";
import AdminLayout from "@/layout/AdminLayout";
import ImageSelector from "@/components/uppy/imageselector";
import Image from "next/image";
type SelectedMedia = {
  id: string;
  url: string;
  type: "image" | "video";
};
export default function SeoSettingsPage() {
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [faviconUrl, setFaviconUrl] = useState("");
  const [iconUrl, setIconUrl] = useState("");
  const [seoId, setSeoId] = useState<string | null>(null);

<<<<<<< HEAD
=======
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectingFor, setSelectingFor] = useState<"favicon" | "icon" | null>(
    null
  );
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string>("");
  const [selectedImages, setSelectedImages] = useState<SelectedMedia[]>([]);

  // دریافت فولدرها
  useEffect(() => {
    async function fetchFolders() {
      try {
        const res = await fetch("/api/folders");
        const data = await res.json();
        const folderNames = data.folders ?? [];
        setFolders(folderNames);
        if (folderNames.length > 0) setSelectedFolder(folderNames[0]);
      } catch (error) {
        console.error("خطا در دریافت فولدرها:", error);
      }
    }
    fetchFolders();
  }, []);

>>>>>>> ab152780fcc9c49d50999eab7bb1eea6617ce341
  // دریافت اطلاعات سئو از سرور
  useEffect(() => {
    async function fetchSeoData() {
      try {
        const res = await fetch("/api/seo");
        const data = await res.json();
        if (data.seo) {
          setSeoId(data.seo.id);
          setMetaTitle(data.seo.metaTitle || "");
          setMetaDescription(data.seo.metaDescription || "");
          setFaviconUrl(data.seo.faviconUrl || "");
          setIconUrl(data.seo.iconUrl || "");
        }
      } catch (err) {
        console.error("خطا در دریافت اطلاعات سئو", err);
      }
    }
    fetchSeoData();
  }, []);

<<<<<<< HEAD
  // آپلود فایل با استفاده از API multer
  const uploadFile = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload-to-public', { method: 'POST', body: formData });
      const data = await res.json();
      return data.url; // URL محلی در public
    } catch (err) {
      console.error('خطا در آپلود فایل', err);
      alert('❌ آپلود تصویر موفق نبود');
      return null;
    }
  };

  // انتخاب فایل برای favicon یا icon
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'favicon' | 'icon') => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    const uploadedUrl = await uploadFile(file);
    if (!uploadedUrl) return;

    if (type === 'favicon') setFaviconUrl(uploadedUrl);
    else setIconUrl(uploadedUrl);
=======
  const handleConfirm = (images: SelectedMedia[]) => {
    if (images.length === 0) return;
    const url = images[0].url;
    if (selectingFor === "favicon") setFaviconUrl(url);
    else if (selectingFor === "icon") setIconUrl(url);
    setIsModalOpen(false);
    setSelectingFor(null);
>>>>>>> ab152780fcc9c49d50999eab7bb1eea6617ce341
  };

  const handleRemoveImage = (type: "favicon" | "icon") => {
    if (type === "favicon") setFaviconUrl("");
    else setIconUrl("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/seo", {
        method: seoId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: seoId,
          metaTitle,
          metaDescription,
          faviconUrl,
          iconUrl,
        }),
      });
      const result = await res.json();

      if (res.ok && result.seo) {
<<<<<<< HEAD
        setSeoId(result.seo.id);
        alert('✅ تنظیمات با موفقیت ذخیره شد!');
=======
        setSeoId(result.seo.id); // همیشه id سرور را ذخیره کن
        alert("✅ تنظیمات با موفقیت ذخیره شد!");
>>>>>>> ab152780fcc9c49d50999eab7bb1eea6617ce341
      } else {
        console.error(result);
        alert("❌ خطا در ذخیره‌سازی اطلاعات");
      }
    } catch (error) {
      console.error(error);
      alert("❌ خطا در ارتباط با سرور");
    }
  };

  return (
    <AdminLayout>
      <h2 className="p-4 text-xl font-bold">سئو صفحه</h2>
      <div className="border-b border-gray-300 mb-6"></div>
<<<<<<< HEAD

      <form onSubmit={handleSubmit} className="w-full max-w-5xl p-6 rounded space-y-8">
        <div className="space-y-6">
          <div>
            <label className="font-bold text-lg block mb-1">عنوان سئو</label>
            <input
              type="text"
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              required
              className="w-full border p-2"
            />
=======
      <form onSubmit={handleSubmit} className="w-full max-w-5xl p-6 rounded">
        <div className="flex flex-col md:flex-row gap-8 items-start justify-between">
          <div className="flex-1 space-y-6">
            <div>
              <label className="font-bold text-lg block mb-1">عنوان سئو</label>
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                required
                className="w-full border p-2"
              />
            </div>
            <div>
              <label className="font-bold text-lg block mb-1">
                توضیحات متا
              </label>
              <textarea
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                className="w-full border p-2 h-24"
              />
            </div>
>>>>>>> ab152780fcc9c49d50999eab7bb1eea6617ce341
          </div>

          <div>
            <label className="font-bold text-lg block mb-1">توضیحات متا</label>
            <textarea
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              className="w-full border p-2 h-24"
            />
          </div>
        </div>

        <div className="flex gap-8">
          {/* Favicon */}
          <div className="w-48 h-48 flex flex-col items-center justify-center relative font-bold text-sm bg-gray-100 rounded">
            {faviconUrl && (
              <>
<<<<<<< HEAD
                <Image src={faviconUrl} width={64} height={64} alt="Favicon" className="h-20" />
=======
                <Image
                  src={faviconUrl}
                  width={320}
                  height={340}
                  alt="Favicon"
                  className="h-20"
                />
>>>>>>> ab152780fcc9c49d50999eab7bb1eea6617ce341
                <button
                  type="button"
                  onClick={() => handleRemoveImage("favicon")}
                  className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-6 h-6 text-xs"
                >
                  ×
                </button>
              </>
<<<<<<< HEAD
            )}
            <input
              type="file"
              accept=".ico,.png,.jpg,.jpeg"
              onChange={(e) => handleFileChange(e, 'favicon')}
              className="mt-2"
            />
=======
            ) : (
              <span>FAV ICON</span>
            )}
            <button
              type="button"
              className="text-blue-600 text-sm underline mt-2"
              onClick={() => {
                setSelectingFor("favicon");
                setIsModalOpen(true);
                setSelectedImages(
                  faviconUrl
                    ? [{ id: faviconUrl, url: faviconUrl, type: "image" }]
                    : []
                );
              }}
            >
              انتخاب Favicon
            </button>
>>>>>>> ab152780fcc9c49d50999eab7bb1eea6617ce341
          </div>

          {/* Icon */}
          <div className="w-48 h-48 flex flex-col items-center justify-center relative font-bold text-sm bg-gray-100 rounded">
            {iconUrl && (
              <>
<<<<<<< HEAD
                <Image src={iconUrl} width={64} height={64} alt="Icon" className="h-20" />
=======
                <Image
                  width={320}
                  height={340}
                  src={iconUrl}
                  alt="Icon"
                  className="h-20"
                />
>>>>>>> ab152780fcc9c49d50999eab7bb1eea6617ce341
                <button
                  type="button"
                  onClick={() => handleRemoveImage("icon")}
                  className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-6 h-6 text-xs"
                >
                  ×
                </button>
              </>
<<<<<<< HEAD
            )}
            <input
              type="file"
              accept=".ico,.png,.jpg,.jpeg"
              onChange={(e) => handleFileChange(e, 'icon')}
              className="mt-2"
            />
=======
            ) : (
              <span>ICON</span>
            )}
            <button
              type="button"
              className="text-blue-600 text-sm underline mt-2"
              onClick={() => {
                setSelectingFor("icon");
                setIsModalOpen(true);
                setSelectedImages(
                  iconUrl ? [{ id: iconUrl, url: iconUrl, type: "image" }] : []
                );
              }}
            >
              انتخاب Icon
            </button>
>>>>>>> ab152780fcc9c49d50999eab7bb1eea6617ce341
          </div>
        </div>

        <div>
          <button
            type="submit"
            className="bg-blue-600 mt-2 mx-auto block text-white px-8 py-2 font-bold rounded hover:bg-blue-700 transition"
          >
            ذخیره
          </button>
        </div>
      </form>
<<<<<<< HEAD
=======

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex justify-center items-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-5xl w-full h-[80vh] flex flex-col">
            <div className="flex justify-between items-center p-4">
              <h3 className="text-lg font-semibold">
                {selectingFor === "favicon" ? "انتخاب Favicon" : "انتخاب Icon"}
              </h3>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setSelectingFor(null);
                }}
                className="text-red-600 hover:bg-red-100 p-2 rounded-full"
                aria-label="بستن مودال"
              >
                ×
              </button>
            </div>

            <div className="flex-grow overflow-auto p-4">
              <ImageSelector
                folders={folders}
                selectedFolder={selectedFolder}
                setSelectedFolder={setSelectedFolder}
                selectedImages={selectedImages}
                setSelectedImages={setSelectedImages}
                setIsModalOpen={setIsModalOpen}
                multiple={false}
                onConfirm={handleConfirm} // updates faviconUrl or iconUrl
              />
            </div>
          </div>
        </div>
      )}
>>>>>>> ab152780fcc9c49d50999eab7bb1eea6617ce341
    </AdminLayout>
  );
}
