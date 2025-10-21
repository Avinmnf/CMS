"use client";

import React, { useState, useEffect } from "react";
import AdminLayout from "@/layout/AdminLayout";
import { useRouter } from "next/router";
import Label from "@/components/form/Label";
import ComponentCard from "@/components/common/ComponentCard";
import TiptapEditor from "@/components/form/editor";
import ImageSelector from "@/components/uppy/imageselector";
import Image from "next/image";

type AttributeState = {
  name: string;
  values: string[];
};

type SelectedMedia = {
  id: string;
  url: string;
  type: "image" | "video";
};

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

  // ✅ Updated: Consistent modal state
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
        if (!cat) setError("Category not found.");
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
      .catch(() => setError("Failed to fetch category data."))
      .finally(() => setLoading(false));
  }, [id]);

  // ✅ Updated: Consistent media handler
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
    if (!newAttributeName.trim()) return setError("Attribute name cannot be empty.");
    if (attributes.some(a => a.name.toLowerCase() === newAttributeName.trim().toLowerCase()))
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
    updated[attrIndex].values.splice(valueIndex, 1);
    setAttributes(updated);
  };

  // Submit form
  const handleSubmit = async () => {
    if (!title.trim()) return setError("Category title is required.");
    if (!id || typeof id !== "string") return setError("Category ID is missing.");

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
      if (!res.ok) throw new Error(result.error || "Failed to update category.");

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
              <div className="bg-red-100 text-red-700 p-2 rounded mb-4">
                {error}
              </div>
            )}
            {message && (
              <div className="bg-green-100 text-green-700 p-2 rounded mb-4">
                {message}
              </div>
            )}

            {/* 📌 فرم دسته‌بندی */}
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

            {/* 📌 ویژگی‌ها */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-4">
              <p className="text-lg font-semibold text-gray-800">ویژگی‌ها</p>
              {attributes.map((attr, attrIndex) => (
                <div
                  key={attrIndex}
                  className="p-4 rounded-lg bg-gray-50/70 border border-gray-200 space-y-4"
                >
                  <div className="flex justify-between items-center">
                    <strong className="font-semibold text-gray-800">
                      {attr.name}
                    </strong>
                    <button
                      onClick={() => handleRemoveAttribute(attrIndex)}
                      className="text-gray-400 hover:text-red-600 p-1 rounded-full hover:bg-red-50 transition-colors"
                    >
                      ❌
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
                          onClick={() =>
                            handleRemoveValue(attrIndex, valIndex)
                          }
                          className="text-blue-500 hover:text-blue-800 hover:bg-blue-200 rounded-full"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      placeholder="Add new value"
                      value={newAttributeValues[attrIndex] || ""}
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
                  placeholder="New attribute name"
                  value={newAttributeName}
                  onChange={(e) => setNewAttributeName(e.target.value)}
                  className="flex-grow border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={handleAddAttribute}
                  className="px-5 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
                >
                  افزودن ویژگی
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

        {/* 📌 ستون کناری */}
        <div className="w-full md:w-1/4">
          {/* ✅ Updated: Improved image selection section */}
          <div className="mb-6 border border-gray-200 p-5 rounded-2xl">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">تصویر شاخص</h3>
            
            {imageUrl ? (
              <div className="relative group bg-white rounded-xl border-2 border-gray-100 p-3 transition-all duration-200">
                {/* Header with Icon */}
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
                      <g id="SVGRepo_tracerCarrier" strokeLinecap="round" strokeLinejoin="round"></g>
                      <g id="SVGRepo_iconCarrier">
                        <circle cx="16" cy="8" r="2" stroke="#1C274C" strokeWidth="1.5"></circle>
                        <path d="M5 13.307L5.81051 12.5542C6.73658 11.6941 8.18321 11.7424 9.04988 12.6623L11.6974 15.4727C12.2356 16.0439 13.1166 16.1209 13.7457 15.6516C14.6522 14.9753 15.9144 15.0522 16.7322 15.8334L19 18" stroke="#1C274C" strokeWidth="1.5" strokeLinecap="round"></path>
                        <path d="M22 12C22 16.714 22 19.0711 20.5355 20.5355C19.0711 22 16.714 22 12 22C7.28595 22 4.92893 22 3.46447 20.5355C2 19.0711 2 16.714 2 12C2 7.28595 2 4.92893 3.46447 3.46447C4.92893 2 7.28595 2 12 2C16.714 2 19.0711 2 20.5355 3.46447C21.5093 4.43821 21.8356 5.80655 21.9449 8" stroke="#1C274C" strokeWidth="1.5" strokeLinecap="round"></path>
                      </g>
                    </svg>
                  </div>
                  <span className="text-sm font-medium text-gray-700">تصویر شاخص</span>
                </div>

                {/* Image Preview */}
                <div className="relative aspect-[5/3] bg-gray-100 rounded-lg overflow-hidden">
                  <Image
                    src={imageUrl}
                    alt="تصویر شاخص دسته بندی"
                    fill
                    className="object-cover"
                    priority
                  />
                </div>

                {/* Footer with Actions */}
                <div className="flex items-center justify-between mt-2">
                  <p className="text-xs text-gray-500 truncate flex-1 mr-2">
                    {imageUrl.split("/").pop()}
                  </p>
                  <button
                    type="button"
                    onClick={() => setImageUrl("")}
                    className="text-red-500 hover:text-red-700 text-xs bg-red-50 px-2 py-1 rounded-md transition-colors"
                  >
                    <svg className="w-4 h-5" viewBox="0 0 24 24" version="1.1" xmlns="http://www.w3.org/2000/svg" fill="#000000">
                      <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
                      <g id="SVGRepo_tracerCarrier" strokeLinecap="round" strokeLinejoin="round"></g>
                      <g id="SVGRepo_iconCarrier">
                        <title>delete_2_line</title>
                        <g id="页面-1" stroke="none" strokeWidth="1" fill="none" fillRule="evenodd">
                          <g id="System" transform="translate(-576.000000, -192.000000)" fillRule="nonzero">
                            <g id="delete_2_line" transform="translate(576.000000, 192.000000)">
                              <path d="M24,0 L24,24 L0,24 L0,0 L24,0 Z M12.5934901,23.257841 L12.5819402,23.2595131 L12.5108777,23.2950439 L12.4918791,23.2987469 L12.4918791,23.2987469 L12.4767152,23.2950439 L12.4056548,23.2595131 C12.3958229,23.2563662 12.3870493,23.2590235 12.3821421,23.2649074 L12.3780323,23.275831 L12.360941,23.7031097 L12.3658947,23.7234994 L12.3769048,23.7357139 L12.4804777,23.8096931 L12.4953491,23.8136134 L12.4953491,23.8136134 L12.5071152,23.8096931 L12.6106902,23.7357139 L12.6232938,23.7196733 L12.6232938,23.7196733 L12.6266527,23.7031097 L12.609561,23.275831 C12.6075724,23.2657013 12.6010112,23.2592993 12.5934901,23.257841 L12.5934901,23.257841 Z M12.8583906,23.1452862 L12.8445485,23.1473072 L12.6598443,23.2396597 L12.6498822,23.2499052 L12.6498822,23.2499052 L12.6471943,23.2611114 L12.6650943,23.6906389 L12.6699349,23.7034178 L12.6699349,23.7034178 L12.678386,23.7104931 L12.8793402,23.8032389 C12.8914285,23.8068999 12.9022333,23.8029875 12.9078286,23.7952264 L12.9118235,23.7811639 L12.8776777,23.1665331 C12.8752882,23.1545897 12.8674102,23.1470016 12.8583906,23.1452862 L12.8583906,23.1452862 Z M12.1430473,23.1473072 C12.1332178,23.1423925 12.1221763,23.1452606 12.1156365,23.1525954 L12.1099173,23.1665331 L12.0757714,23.7811639 C12.0751323,23.7926639 12.0828099,23.8018602 12.0926481,23.8045676 L12.108256,23.8032389 L12.3092106,23.7104931 L12.3186497,23.7024347 L12.3186497,23.7024347 L12.3225043,23.6906389 L12.340401,23.2611114 L12.337245,23.2485176 L12.337245,23.2485176 L12.3277531,23.2396597 L12.1430473,23.1473072 Z" id="MingCute" fillRule="nonzero"></path>
                              <path d="M14.2792,2 C15.1401,2 15.9044,2.55086 16.1766,3.36754 L16.7208,5 L20,5 C20.5523,5 21,5.44772 21,6 C21,6.55227 20.5523,6.99998 20,7 L19.9975,7.07125 L19.9975,7.07125 L19.1301,19.2137 C19.018,20.7837 17.7117,22 16.1378,22 L7.86224,22 C6.28832,22 4.982,20.7837 4.86986,19.2137 L4.00254,7.07125 C4.00083,7.04735 3.99998,7.02359 3.99996,7 C3.44769,6.99998 3,6.55227 3,6 C3,5.44772 3.44772,5 4,5 L7.27924,5 L7.82339,3.36754 C8.09562,2.55086 8.8599,2 9.72076,2 L14.2792,2 Z M17.9975,7 L6.00255,7 L6.86478,19.0712 C6.90216,19.5946 7.3376,20 7.86224,20 L16.1378,20 C16.6624,20 17.0978,19.5946 17.1352,19.0712 L17.9975,7 Z M10,10 C10.51285,10 10.9355092,10.386027 10.9932725,10.8833761 L11,11 L11,16 C11,16.5523 10.5523,17 10,17 C9.48715929,17 9.06449214,16.613973 9.00672766,16.1166239 L9,16 L9,11 C9,10.4477 9.44771,10 10,10 Z M14,10 C14.5523,10 15,10.4477 15,11 L15,16 C15,16.5523 14.5523,17 14,17 C13.4477,17 13,16.5523 13,16 L13,11 C13,10.4477 13.4477,10 14,10 Z M14.2792,4 L9.72076,4 L9.38743,5 L14.6126,5 L14.2792,4 Z" id="形状" fill="#5e5e5e"></path>
                            </g>
                          </g>
                        </g>
                      </g>
                    </svg>
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 px-4 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50 mb-4">
                <svg className="w-8 h-8 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="text-gray-500 text-sm">تصویر شاخصی وجود ندارد</p>
              </div>
            )}

            <button
              type="button"
              onClick={openMediaModal}
              className="w-full bg-blue-50 text-gray-700 px-3 py-2 rounded text-sm hover:bg-blue-100 transition-colors"
            >
              {imageUrl ? 'تغییر تصویر شاخص' : 'انتخاب تصویر شاخص'}
            </button>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full flex items-center justify-center px-5 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-300 hover:text-gray-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? <LoadingSpinner /> : "ذخیره تغییرات"}
            </button>
          </div>
        </div>

        {/* ✅ Updated: Consistent modal like product pages */}
        {isMediaModalOpen && (
          <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4">
            <div className="bg-white p-4 rounded-2xl shadow-xl w-full max-w-6xl h-[90vh] overflow-hidden relative flex flex-col">
              <div className="flex-shrink-0 flex justify-between items-center p-2 border-b">
                <h3 className="text-lg font-semibold">انتخاب تصویر شاخص</h3>
                <button 
                  onClick={() => setIsMediaModalOpen(false)} 
                  className="text-red-600 hover:bg-red-100 p-2 rounded-full"
                >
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
                  setIsModalOpen={setIsMediaModalOpen}
                  multiple={false}
                  onConfirm={handleMediaConfirm}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}