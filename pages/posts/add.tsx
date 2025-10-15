"use client";

import React, { useEffect, useState } from "react";
import AdminLayout from "../../layout/AdminLayout";
import TiptapEditor from "../../components/form/editor";
import ComponentCard from "../../components/common/ComponentCard";
import Label from "../../components/form/Label";
import Input from "../../components/form/input/InputField";
import { Calendar } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import TimePicker from "react-multi-date-picker/plugins/time_picker";
import ImageSelector from "@/components/uppy/imageselector";
import Image from "next/image";

interface Category {
  id: string;
  title: string;
}

interface SelectedImage {
  id: string;
  url: string;
}

export interface ProductCategory {
  id: string;
  title: string;
}

export interface Post {
  id: string;
  title: string;
  createdAt: string;
  status: string;
  imageUrl?: string;
  category?: Category; // normal post category
  relatedProductCategories?: ProductCategory[];
}
type TagOrCategory = {
  id: string;
  name: string;
  type: "tag" | "category";
  selectedCategoryIds?: string[];
};

type TagPayload = {
  id?: string; // existing tag ID if it exists
  name: string;
  categories?: string[]; // array of ProductCategory IDs
};

export default function AddPost() {
  // ===== State ها =====
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [description, setDescription] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [canonical, setCanonical] = useState("");
  const [content, setContent] = useState("");
  const [isSlider, setIsSlider] = useState(false);
  const [isFeature, setIsFeature] = useState(false);
  const [isImportant, setIsImportant] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [isIndexed, setIsIndexed] = useState(true); // پیش فرض true

  const [categoryId, setCategoryId] = useState<string>("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [postStatus, setPostStatus] = useState("draft");

  const [publishDate, setPublishDate] = useState<Date | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [tempDate, setTempDate] = useState<Date | null>(null);

  const [posts, setPosts] = useState<Post[]>([]); // جدول پست‌ها

  const [selectedFolder, setSelectedFolder] = useState("");
  const [uploadedImages, setUploadedImages] = useState<
    { url: string; fileName: string }[]
  >([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);

  const [tags, setTags] = useState<TagOrCategory[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [suggestions, setSuggestions] = useState<TagOrCategory[]>([]);
  const recommendedTag = "پیشنهاد شده"; // example

  // product categories
  const [productCategories, setProductCategories] = useState<ProductCategory[]>(
    []
  );
  const [selectedProductCategoryIds, setSelectedProductCategoryIds] = useState<
    string[]
  >([]);
  const fetchProductCategories = async () => {
    try {
      const res = await fetch("/api/product-categories");
      const data: ProductCategory[] = await res.json();
      if (Array.isArray(data)) {
        const filtered = data.filter(
          (category) => category.title !== "بدون دسته بندی"
        );
        setProductCategories(filtered);
      }
    } catch (err) {
      console.error("Error fetching product categories:", err);
    }
  };

  useEffect(() => {
    fetchProductCategories();
  }, []);

  const fetchTagSuggestions = async (query: string) => {
    if (query.length < 2) {
      setSuggestions([]);
      return;
    }

    try {
      const res = await fetch(
        `/api/tagsearch/tagsearch?query=${encodeURIComponent(query)}`
      );
      const data = await res.json();

      setSuggestions(data.suggestions || []); // now includes tags + categories
    } catch (err) {
      console.error(err);
      setSuggestions([]);
    }
  };

  // ===== Fetch Categories =====
  const fetchCats = async () => {
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "list" }),
      });
      const data = await res.json();
      if (data.categories && Array.isArray(data.categories)) {
        setCategories(data.categories);
      }
    } catch (err) {
      console.error("Error loading categories:", err);
    }
  };

  useEffect(() => {
    fetchCats();
    fetchPosts(); // لیست پست‌ها هنگام لود
  }, []);

  // ===== Fetch Posts =====
  const fetchPosts = async () => {
    try {
      const res = await fetch("/api/posts");
      const data = await res.json();
      if (Array.isArray(data)) setPosts(data);
    } catch (err) {
      console.error("Error fetching posts:", err);
    }
  };

  const handleAddTag = () => {
    const value = tagInput.trim();
    if (!value) return;

    const newTag: TagOrCategory = { id: value, name: value, type: "tag" }; // default type for manual input

    if (!tags.some((t) => t.id === newTag.id && t.type === newTag.type)) {
      setTags([...tags, newTag]);
    }

    setTagInput("");
    setSuggestions([]);
  };

  const handleAddRecommendedTag = () => {
    const newTag: TagOrCategory = {
      id: recommendedTag,
      name: recommendedTag,
      type: "tag",
    };
    if (!tags.some((t) => t.id === newTag.id && t.type === newTag.type)) {
      setTags([...tags, newTag]);
    }
  };

  const isPastDate = (date: Date) => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return date < now;
  };

  const handleConfirm = () => {
    if (tempDate && !isPastDate(tempDate)) {
      setPublishDate(tempDate);
      setPostStatus("scheduled");
    }
    setShowCalendar(false);
  };

  // ===== Submit Post =====
  const handleSubmit = async () => {
    try {
      setStatus("در حال ارسال... ⏳");

      const finalSlug = slug || title.trim().replace(/\s+/g, "-").toLowerCase();

      // Convert frontend tags to API payload format (only id and name)
      const tagsPayload = tags.length
        ? tags.map((t: TagOrCategory) => ({
            id: t.id && t.id !== t.name ? t.id : undefined, // existing id or undefined for new
            name: t.name,
          }))
        : [];

      const payload: any = {
        title,
        slug: finalSlug,
        seoTitle,
        seoDescription,
        description,
        canonical,
        imageUrl,
        imageAlt,
        content,
        isSlider,
        isFeature,
        isImportant,
        isDeleted,
        postStatus,
        categoryId: categoryId || undefined,
        tags: tagsPayload,
        relatedProductCategoryIds: selectedProductCategoryIds,

        publishDate: publishDate ? publishDate.toISOString() : undefined,
        isIndexed,
      };
      console.log("Submitting payload:", payload);

      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      console.log("CreatePost Response:", data);

      if (!res.ok || !data.post?.id) {
        setStatus(`❌ خطا در ایجاد پست: ${JSON.stringify(data.error || data)}`);
        return;
      }

      setStatus("✅ پست با موفقیت ایجاد شد!");

      // ===== دریافت دوباره پست‌ها و آپدیت جدول =====
      if (typeof fetchPosts === "function") fetchPosts();
    } catch (error) {
      console.error("Network Error:", error);
      setStatus("❌ خطا در ارتباط با سرور");
    }
  };

  // ===== Fetch Folders =====
  useEffect(() => {
    async function fetchFolders() {
      const res = await fetch("/api/folders");
      if (res.ok) {
        const data = await res.json();
        if (data.folders?.length) {
          setFolders(data.folders);
          setSelectedFolder(data.folders[0]);
        }
      }
    }
    fetchFolders();
  }, []);

  useEffect(() => {
    if (!isModalOpen || !selectedFolder) return;
    async function fetchGalleryData() {
      const res = await fetch(
        `/api/gallery-images?folder=${encodeURIComponent(selectedFolder)}`
      );
      const data = await res.json();
      setUploadedImages(data.images || []);
    }
    fetchGalleryData();
  }, [isModalOpen, selectedFolder]);

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6">
        <div className="w-full md:w-3/4">
          <ComponentCard title="افزودن پست جدید">
            <div className="space-y-6 ">
              {/* unchanged fields */}
              <div>
                <Label className="font-bold text-md">عنوان</Label>
                <Input
                  name="title"
                  onChange={(e) => setTitle(e.target.value)}
                  type="text"
                  placeholder="عنوان"
                />
              </div>
              <div>
                <Label className="font-bold text-md">آدرس صفحه</Label>
                <Input
                  name="slug"
                  onChange={(e) => setSlug(e.target.value)}
                  type="text"
                  placeholder="آدرس صفحه"
                />
              </div>
              <div>
                <Label className="font-bold text-md">عنوان سئو</Label>
                <Input
                  type="text"
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder="عنوان سئو"
                />
              </div>
              <div>
                <Label className="font-bold text-md">کنونیکال آدرس</Label>
                <Input
                  type="text"
                  onChange={(e) => setCanonical(e.target.value)}
                  placeholder="کنونیکال آدرس"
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
              <div>
                {/* switches */}
                <Label className="p-10 mt-10 bg-gray-50 rounded-2xl">
                  <div className="flex flex-row justify-around w-full">
                    {[
                      {
                        label: "اسلایدر",
                        checked: isSlider,
                        setter: setIsSlider,
                      },
                      {
                        label: "ویژه",
                        checked: isFeature,
                        setter: setIsFeature,
                      },
                      {
                        label: "مهم",
                        checked: isImportant,
                        setter: setIsImportant,
                      },
                      {
                        label: "حذف‌ شده",
                        checked: isDeleted,
                        setter: setIsDeleted,
                      },
                    ].map(({ label, checked, setter }) => (
                      <label
                        key={label}
                        className="flex items-center gap-3 cursor-pointer select-none"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => setter(e.target.checked)}
                          className="peer hidden"
                        />
                        <span className="w-5 h-5 flex justify-center items-center rounded-md border-2 border-gray-400 peer-checked:border-blue-600 peer-checked:bg-blue-600 transition-colors duration-200">
                          <svg
                            className="w-4 h-4 text-white opacity-0 peer-checked:opacity-100 transition-opacity duration-200"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={3}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        </span>
                        <span className="text-gray-700 font-medium">
                          {label}
                        </span>
                      </label>
                    ))}
                  </div>
                </Label>
                <Label>
                  <div className="mt-6">
                    <label className="block font-bold text-md mb-1">
                      محتوا
                    </label>
                    <TiptapEditor value={content} onChange={setContent} />
                  </div>
                </Label>
              </div>

              <div className="mt-6 relative">
                <Label className="font-bold text-lg">تگ‌ها</Label>

                {/* Recommended Tag Button */}
                <div className="flex flex-wrap mt-2 gap-2">
                  <button
                    type="button"
                    onClick={handleAddRecommendedTag}
                    className={`flex items-center px-2 py-2 rounded-xl text-sm font-semibold transition-colors duration-300 ${
                      tags.some(
                        (t) => t.name === recommendedTag && t.type === "tag"
                      )
                        ? "bg-blue-900 text-white"
                        : "bg-blue-200 text-gray-700"
                    }`}
                  >
                    <span
                      className={`inline-block transition-all duration-300 transform ${
                        tags.some(
                          (t) => t.name === recommendedTag && t.type === "tag"
                        )
                          ? "opacity-100 scale-100 mr-1"
                          : "opacity-0 scale-0 -mr-2"
                      }`}
                    >
                      <svg
                        className="w-4 h-4 pl-1"
                        viewBox="0 0 1920 1920"
                        fill="currentColor"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M1743.858 267.012 710.747 1300.124 176.005 765.382 0 941.387l710.747 710.871 1209.24-1209.116z"
                          fill="currentColor"
                          fillRule="evenodd"
                        />
                      </svg>
                    </span>
                    {recommendedTag}
                  </button>
                </div>

                {/* Tag Input */}
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => {
                    const value = e.target.value;
                    setTagInput(value);
                    fetchTagSuggestions(value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  placeholder="تگ را وارد کرده و Enter بزنید"
                  className="w-full p-2 border-none rounded-md bg-gray-200 focus:outline-none focus:ring focus:ring-blue-200"
                />
                {suggestions.length > 0 && (
                  <ul className="absolute z-10 w-full mt-1 bg-white border rounded-md max-h-40 overflow-y-auto shadow-lg">
                    {suggestions.map((s) => (
                      <li
                        key={s.id + s.type}
                        className="p-2 cursor-pointer hover:bg-gray-100 flex justify-between"
                        onClick={() => {
                          if (
                            !tags.some(
                              (t) => t.id === s.id && t.type === s.type
                            )
                          ) {
                            setTags([...tags, s]);
                          }
                          setTagInput("");
                          setSuggestions([]);
                        }}
                      >
                        <span>{s.name}</span>
                        <span className="text-xs text-gray-400">{s.type}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Selected Tags */}
                <div className="flex flex-wrap mt-2 gap-2">
                  {tags.map((tag, index) => (
                    <span
                      key={index}
                      className="bg-blue-200 text-black px-2 py-2 rounded-xl text-sm font-semibold flex items-center gap-2"
                    >
                      {tag.name}{" "}
                      <span className="text-xs text-gray-600">
                        ({tag.type})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setTags(tags.filter((_, i) => i !== index))
                        }
                        className="text-red-500 hover:text-red-700"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </ComponentCard>
        </div>
        {/* Image + Category card — unchanged */}
        <div className="w-full md:w-1/4">
          <div>
            <div className="mb-6 border border-gray-200 p-5 rounded-2xl shadow">
              <p className="font-semibold">تصویر شاخص</p>

              {imageUrl && (
                <div className="relative mt-3">
                  {(() => {
                    const ext = imageUrl.split(".").pop()?.toLowerCase();
                    const isVideo =
                      ext === "mp4" ||
                      ext === "avi" ||
                      ext === "mov" ||
                      ext === "webm";

                    if (isVideo) {
                      return (
                        <video
                          src={imageUrl}
                          className="rounded-md w-full"
                          controls
                          muted
                          loop
                        />
                      );
                    } else {
                      return (
                        <Image
                          src={imageUrl}
                          alt="پیش‌نمایش"
                          width={320}
                          height={340}
                          className="rounded-md w-full"
                        />
                      );
                    }
                  })()}

                  <button
                    type="button"
                    onClick={() => setImageUrl("")}
                    className="absolute top-1 right-1 bg-red-600 text-white w-5 h-5 text-sm font-bold flex items-center justify-center hover:bg-red-700 shadow"
                    title="حذف تصویر"
                  >
                    &times;
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="w-full py-2 mt-4 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                انتخاب یا آپلود تصویر
              </button>

              {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 z-50 flex justify-center items-center w-full">
                  <div className="bg-white p-4 rounded-2xl shadow  w-8/12 h-8/12 overflow-hidden relative">
                    <button
                      onClick={() => setIsModalOpen(false)}
                      className="absolute top-2 right-2 text-red-600 text-lg"
                    >
                      ✕
                    </button>
                    <ImageSelector
                      folders={folders}
                      selectedFolder={selectedFolder}
                      setSelectedFolder={setSelectedFolder}
                      selectedImages={selectedImages}
                      setSelectedImages={setSelectedImages}
                      setIsModalOpen={setIsModalOpen}
                      multiple={false}
                      onConfirm={(selected) => {
                        if (selected.length > 0) setImageUrl(selected[0].url); // <-- note .url here
                        setIsModalOpen(false);
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="mt-4">
                <label className="block mb-1">توضیح تصویر</label>
                <input
                  type="text"
                  value={imageAlt}
                  onChange={(e) => setImageAlt(e.target.value)}
                  className="w-full p-2 rounded-md border border-gray-300 text-sm"
                />
              </div>
            </div>

            <div className="p-4 border rounded-2xl border-gray-200 shadow mt-8">
              <label className="block mb-2 font-semibold">کتگوری </label>
              <label className="block mt-4 text-sm font-medium text-gray-700">
                دسته‌ بندی
              </label>
              <select
                className="mt-1 block w-full rounded border-gray-300 border p-2 focus:border-blue-500 focus:ring-blue-500 text-sm bg-blue-100"
                defaultValue=""
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <option className="h-12" value="">
                  انتخاب دسته‌ بندی
                </option>
                {categories.map((category: { id: string; title: string }) => (
                  <option key={category.id} value={category.id}>
                    {category.title}
                  </option>
                ))}
              </select>
              <label className="block mt-4 text-sm font-medium text-gray-700">
                زبان{" "}
              </label>
              <select className="mt-1 block w-full rounded border-gray-300 border p-2 focus:border-blue-500 focus:ring-blue-500 text-sm bg-blue-100">
                <option value="">فارسی</option>
              </select>
              <label className="block mt-4 text-sm font-medium text-gray-700">
                Subcategory
              </label>
              <select className="mt-1 block w-full rounded border-gray-300 border p-2 focus:border-blue-500 focus:ring-blue-500 text-sm bg-blue-100">
                <option>select a category</option>
              </select>
            </div>
            <div className="mt-4">
              <label className="block mb-2 font-semibold">
                دسته‌بندی محصولات مرتبط
              </label>
              <div className="flex flex-col gap-2 max-h-60 overflow-y-auto border p-2 rounded bg-blue-100">
                {productCategories.map((cat) => (
                  <label
                    key={cat.id}
                    className="inline-flex items-center gap-2"
                  >
                    <input
                      type="checkbox"
                      value={cat.id}
                      checked={selectedProductCategoryIds.includes(cat.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedProductCategoryIds([
                            ...selectedProductCategoryIds,
                            cat.id,
                          ]);
                        } else {
                          setSelectedProductCategoryIds(
                            selectedProductCategoryIds.filter(
                              (id) => id !== cat.id
                            )
                          );
                        }
                      }}
                      className="accent-blue-500"
                    />
                    {cat.title}
                  </label>
                ))}
              </div>
            </div>

            {/* Post status (draft/published/scheduled) select */}
            <div className="mt-6 border border-gray-200 p-5 rounded-2xl ">
              <label className="block mb-2 font-semibold">زمان انتشار</label>

              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowCalendar(!showCalendar)}
                    className="w-full p-2 border border-gray-300 rounded-md text-right"
                  >
                    {publishDate
                      ? new Date(publishDate).toLocaleString("fa-IR")
                      : "انتخاب تاریخ انتشار"}
                  </button>
                  {showCalendar && (
                    <div className="absolute top-20 z-10 mt-1 rounded-b-md">
                      <Calendar
                        className="p-4"
                        value={tempDate}
                        onChange={(date: any) =>
                          setTempDate(date ? new Date(date) : null)
                        }
                        calendar={persian}
                        locale={persian_fa}
                        format="YYYY/MM/DD HH:mm"
                        plugins={[<TimePicker position="bottom" />]}
                        minDate={new Date()} // جلوگیری از تاریخ گذشته
                      />
                      <div className="flex border-t divide-x">
                        <button
                          type="button"
                          onClick={() => {
                            setPublishDate(null);
                            setShowCalendar(false);
                          }}
                          className="w-1/2 p-2 bg-stone-50 text-red-600 text-sm font-semibold rounded-b-md hover:bg-gray-100"
                        >
                          حذف زمان‌بندی
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirm}
                          className="w-1/2 p-2  text-green-600 text-sm bg-stone-50 font-semibold rounded-b-md hover:bg-gray-100"
                        >
                          تأیید
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                {publishDate && (
                  <p className="mt-2 text-sm text-gray-600">
                    زمان انتشار: {new Date(publishDate).toLocaleString("fa-IR")}
                  </p>
                )}
              </>
            </div>
            <label className="flex items-center gap-2 mt-4 cursor-pointer">
              <input
                type="checkbox"
                checked={isIndexed}
                onChange={(e) => setIsIndexed(e.target.checked)}
                className="h-4 w-4"
              />
              <span>اجازه ایندکس توسط موتورهای جستجو</span>
            </label>

            <div className="flex flex-col gap-4 mt-10 border border-gray-200 rounded-2xl p-5 shadow">
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="radio"
                    name="postStatus"
                    checked={postStatus === "draft"}
                    onChange={() => {
                      setPostStatus("draft");
                      setPublishDate(null); // Clear publish date if switching to draft
                    }}
                    className="peer hidden"
                  />
                  <span className="w-5 h-5 flex justify-center items-center rounded-full border-2 border-gray-400 peer-checked:border-blue-600 peer-checked:bg-blue-600 transition-colors duration-200">
                    {postStatus === "draft" && (
                      <span className="w-3 h-3 rounded-full bg-blue-600"></span>
                    )}
                  </span>
                  <span className="text-gray-700 text-base">پیش نویس</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="radio"
                    name="postStatus"
                    checked={postStatus === "published"}
                    onChange={() => {
                      setPostStatus("published");
                      setPublishDate(null); // Clear publish date if switching to published
                    }}
                    className="peer hidden"
                  />
                  <span className="w-5 h-5 flex justify-center items-center rounded-full border-2 border-gray-400 peer-checked:border-blue-600 peer-checked:bg-blue-600 transition-colors duration-200">
                    {postStatus === "published" && (
                      <span className="w-3 h-3 rounded-full bg-blue-600"></span>
                    )}
                  </span>
                  <span className="text-gray-700 text-base">منتشر شده</span>
                </label>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="px-5 py-3 text-base font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
                >
                  ذخیره پست
                </button>
              </div>
              {status && (
                <p className="mt-4 text-sm text-green-600 text-center">
                  {status}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
