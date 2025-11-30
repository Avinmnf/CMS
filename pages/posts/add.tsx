"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
import PostFaqs from "@/components/faq/PostFaqs";
import Image from "next/image";
import {
  FaSave,
  FaTimes,
  FaImage,
  FaVideo,
  FaLink,
  FaSearch,
  FaFileAlt,
  FaFolder,
  FaTag,
  FaCalendarAlt,
  FaCheckCircle,
  FaArrowLeft,
  FaEye,
  FaSlidersH,
  FaStar,
  FaExclamationCircle,
  FaTrash,
  FaGlobe,
} from "react-icons/fa";

type SelectedMedia = {
  id: string;
  url: string;
  type: "image" | "video";
};

interface Category {
  id: string;
  title: string;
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
  videoUrl?: string;
  category?: Category;
  relatedProductCategories?: ProductCategory[];
  faqs?: Faq[];
}

type TagOrCategory = {
  id: string;
  name: string;
  type: "tag" | "category";
  selectedCategoryIds?: string[];
};

type TagPayload = {
  id?: string;
  name: string;
  categories?: string[];
};

type Faq = {
  id?: string;
  question: string;
  answer: string;
};

// FAQ Component
function PostFaqsComponent({
  faqs,
  onFaqsChange,
  editable = true,
}: {
  faqs: Faq[];
  onFaqsChange: (faqs: Faq[]) => void;
  editable?: boolean;
}) {
  // Add new empty FAQ
  const addFaq = () => {
    const newFaqs = [...faqs, { question: "", answer: "" }];
    onFaqsChange(newFaqs);
  };

  // Update FAQ locally
  const updateFaq = (
    index: number,
    key: "question" | "answer",
    value: string
  ) => {
    const newFaqs = [...faqs];
    newFaqs[index][key] = value;
    onFaqsChange(newFaqs);
  };

  // Remove FAQ locally
  const removeFaq = (index: number) => {
    const newFaqs = [...faqs];
    newFaqs.splice(index, 1);
    onFaqsChange(newFaqs);
  };

  return (
    <div className="space-y-6 p-6 border border-gray-200 rounded-2xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl">
            <svg
              className="w-5 h-5 text-blue-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">سوالات متداول</h2>
            <p className="text-sm text-gray-500 mt-1">
              پرسش و پاسخ های مرتبط با محصول
            </p>
          </div>
        </div>

        {editable && (
          <button
            type="button"
            onClick={addFaq}
            className="flex items-center gap-2 bg-gray-600 text-white px-4 py-3 rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 active:scale-95"
          >
            <div className="p-1 bg-white/20 rounded-lg">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
            </div>
            افزودن سوال
          </button>
        )}
      </div>

      {/* Empty State */}
      {faqs.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-2xl bg-gradient-to-br from-gray-50/50 to-gray-100/30">
          <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-gray-200 to-gray-300 rounded-2xl flex items-center justify-center">
            <svg
              className="w-8 h-8 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01"
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-600 mb-2">
            هنوز سوالی اضافه نشده
          </h3>
          <p className="text-gray-400 text-sm">
            با افزودن سوالات متداول به کاربران خود کمک کنید
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="group relative bg-white rounded-2xl border border-gray-100 p-6 hover:border-gray-200 transition-all duration-200 shadow-sm hover:shadow-md"
            >
              {/* Background Pattern */}

              {editable ? (
                <div className="space-y-4">
                  {/* Question Input */}
                  <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <span className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                        سوال
                      </span>
                    </label>
                    <input
                      type="text"
                      placeholder="مثال: گارانتی این محصول چند ساله است؟"
                      value={faq.question}
                      onChange={(e) =>
                        updateFaq(index, "question", e.target.value)
                      }
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-200 placeholder:text-gray-400"
                    />
                  </div>

                  {/* Answer Input */}
                  <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <span className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                        پاسخ
                      </span>
                    </label>
                    <textarea
                      placeholder="مثال: این محصول دارای ۲۴ ماه گارانتی رسمی از شرکت ... می‌باشد"
                      value={faq.answer}
                      onChange={(e) =>
                        updateFaq(index, "answer", e.target.value)
                      }
                      rows={3}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-200 resize-none placeholder:text-gray-400"
                    />
                  </div>

                  {/* Delete Button */}
                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => removeFaq(index)}
                      className="flex items-center gap-2 px-4 py-2 text-red-500 hover:bg-red-50 rounded-lg transition-all duration-200 hover:text-red-600 active:scale-95"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                      حذف
                    </button>
                  </div>
                </div>
              ) : (
                /* Read-only View */
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-blue-50 rounded-lg mt-1">
                      <svg
                        className="w-4 h-4 text-blue-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01"
                        />
                      </svg>
                    </div>
                    <p className="font-semibold text-gray-900 leading-relaxed">
                      {faq.question}
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-green-50 rounded-lg mt-1">
                      <svg
                        className="w-4 h-4 text-green-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </div>
                    <p className="text-gray-700 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
export default function AddPost() {
  const router = useRouter();

  // ===== Basic State =====
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [description, setDescription] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [canonical, setCanonical] = useState("");
  const [content, setContent] = useState("");
  const [isSlider, setIsSlider] = useState(false);
  const [isFeature, setIsFeature] = useState(false);
  const [isImportant, setIsImportant] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [isIndexed, setIsIndexed] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // ===== FAQ State =====
  const [faqs, setFaqs] = useState<Faq[]>([]);

  // ===== Media State =====
  const [imageUrl, setImageUrl] = useState<string>("");
  const [videoUrl, setVideoUrl] = useState<string>("");

  // ===== Modal State =====
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState("default");
  const [selectedImages, setSelectedImages] = useState<SelectedMedia[]>([]);
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"image" | "video">("image");

  // ===== Category & Tag State =====
  const [categoryId, setCategoryId] = useState<string>("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [postStatus, setPostStatus] = useState("draft");
  const [publishDate, setPublishDate] = useState<Date | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [tempDate, setTempDate] = useState<Date | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [tags, setTags] = useState<TagOrCategory[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [suggestions, setSuggestions] = useState<TagOrCategory[]>([]);
  const recommendedTag = "پیشنهاد ما";

  // ===== Product Categories =====
  const [productCategories, setProductCategories] = useState<ProductCategory[]>(
    []
  );
  const [selectedProductCategoryIds, setSelectedProductCategoryIds] = useState<
    string[]
  >([]);

  // ===== SEO Validation states =====
  const [seoTitleLength, setSeoTitleLength] = useState(0);
  const [seoDescriptionLength, setSeoDescriptionLength] = useState(0);
  const [seoTitleStatus, setSeoTitleStatus] = useState<
    "optimal" | "short" | "long" | "empty"
  >("empty");
  const [seoDescriptionStatus, setSeoDescriptionStatus] = useState<
    "optimal" | "short" | "long" | "empty"
  >("empty");

  // ===== SEO Validation Functions =====
  const validateSeoTitle = (text: string) => {
    const length = text.length;
    setSeoTitleLength(length);

    if (length === 0) {
      setSeoTitleStatus("empty");
    } else if (length < 50) {
      setSeoTitleStatus("short");
    } else if (length > 60) {
      setSeoTitleStatus("long");
    } else {
      setSeoTitleStatus("optimal");
    }
  };

  const validateSeoDescription = (text: string) => {
    const length = text.length;
    setSeoDescriptionLength(length);

    if (length === 0) {
      setSeoDescriptionStatus("empty");
    } else if (length < 150) {
      setSeoDescriptionStatus("short");
    } else if (length > 160) {
      setSeoDescriptionStatus("long");
    } else {
      setSeoDescriptionStatus("optimal");
    }
  };

  // Update the existing handlers to include SEO validation
  const handleSeoTitleChange = (value: string) => {
    setSeoTitle(value);
    validateSeoTitle(value);
  };

  const handleSeoDescriptionChange = (value: string) => {
    setSeoDescription(value);
    validateSeoDescription(value);
  };

  // SEO Status component for inline display
  const SeoStatusInline = ({
    status,
    currentLength,
    optimalRange,
  }: {
    status: "optimal" | "short" | "long" | "empty";
    currentLength: number;
    optimalRange: string;
  }) => {
    const getStatusConfig = () => {
      switch (status) {
        case "optimal":
          return {
            color: "text-green-600",
            icon: FaCheckCircle,
            message: "مناسب",
          };
        case "short":
          return {
            color: "text-yellow-600",
            icon: FaExclamationCircle,
            message: "کوتاه",
          };
        case "long":
          return {
            color: "text-red-600",
            icon: FaExclamationCircle,
            message: "طولانی",
          };
        default:
          return {
            color: "text-gray-600",
            icon: FaExclamationCircle,
            message: "خالی",
          };
      }
    };

    const config = getStatusConfig();
    const IconComponent = config.icon;

    return (
      <div className="flex items-center gap-2 text-sm">
        <IconComponent className={`text-sm ${config.color}`} />
        <span className={`font-medium ${config.color}`}>{config.message}</span>
        <span className="text-gray-500">
          ({currentLength} از {optimalRange} کاراکتر)
        </span>
      </div>
    );
  };

  // ===== Fetch Functions =====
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
      setSuggestions(data.suggestions || []);
    } catch (err) {
      console.error(err);
      setSuggestions([]);
    }
  };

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

  const fetchPosts = async () => {
    try {
      const res = await fetch("/api/posts");
      const data = await res.json();
      if (Array.isArray(data)) setPosts(data);
    } catch (err) {
      console.error("Error fetching posts:", err);
    }
  };

  // ===== Effects =====
  useEffect(() => {
    fetchCats();
    fetchPosts();
    fetchProductCategories();
  }, []);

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

  // ===== Media Functions =====
  const openMediaModal = (mode: "image" | "video") => {
    setModalMode(mode);
    setSelectedImages([]);
    setIsMediaModalOpen(true);
  };

  const handleMediaConfirm = (selected: SelectedMedia[]) => {
    if (selected.length === 0) {
      setIsMediaModalOpen(false);
      return;
    }

    const selectedItem = selected[0];
    if (modalMode === "image") {
      setImageUrl(selectedItem.url);
    } else if (modalMode === "video") {
      setVideoUrl(selectedItem.url);
    }
    setIsMediaModalOpen(false);
  };

  // ===== FAQ Functions =====
  const handleFaqsChange = (newFaqs: Faq[]) => {
    setFaqs(newFaqs);
  };

  // ===== Other Functions =====
  const handleAddTag = () => {
    const value = tagInput.trim();
    if (!value) return;

    const newTag: TagOrCategory = { id: value, name: value, type: "tag" };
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
    if (!title.trim()) {
      setStatus("❌ عنوان پست الزامی است");
      return;
    }

    setLoading(true);
    setStatus(null);

    try {
      const finalSlug = slug || title.trim().replace(/\s+/g, "-").toLowerCase();

      const tagsPayload = tags.length
        ? tags.map((t: TagOrCategory) => ({
            id: t.id && t.id !== t.name ? t.id : undefined,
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
        videoUrl,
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
        faqs: faqs.filter((faq) => faq.question.trim() && faq.answer.trim()), // Only include valid FAQs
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

      setShowSuccessModal(true);
    } catch (error) {
      console.error("Network Error:", error);
      setStatus("❌ خطا در ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  };

  const handleSuccessModalClose = () => {
    setShowSuccessModal(false);
    router.push("/posts");
  };

  // Update the inputFields array to include SEO validation
  const inputFields = [
    {
      label: "عنوان پست",
      value: title,
      onChange: setTitle,
      placeholder: "عنوان پست را وارد کنید...",
      icon: FaFileAlt,
      required: true,
    },
    {
      label: "آدرس صفحه (Slug)",
      value: slug,
      onChange: setSlug,
      placeholder: "آدرس صفحه را وارد کنید...",
      icon: FaLink,
    },
    {
      label: "عنوان سئو",
      value: seoTitle,
      onChange: handleSeoTitleChange,
      placeholder: "عنوان سئو را وارد کنید (۵۰-۶۰ کاراکتر)...",
      icon: FaSearch,
      seoValidation: true,
      seoStatus: seoTitleStatus,
      currentLength: seoTitleLength,
      optimalRange: "۶۰",
    },
    {
      label: "آدرس کنونیکال",
      value: canonical,
      onChange: setCanonical,
      placeholder: "آدرس کنونیکال را وارد کنید...",
      icon: FaLink,
    },
  ];

  const switchOptions = [
    {
      label: "اسلایدر",
      checked: isSlider,
      setter: setIsSlider,
      icon: FaSlidersH,
    },
    { label: "ویژه", checked: isFeature, setter: setIsFeature, icon: FaStar },
    {
      label: "مهم",
      checked: isImportant,
      setter: setIsImportant,
      icon: FaExclamationCircle,
    },
    {
      label: "حذف‌ شده",
      checked: isDeleted,
      setter: setIsDeleted,
      icon: FaTrash,
    },
  ];

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-50/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  ایجاد پست جدید
                </h1>
                <p className="mt-2 text-sm text-gray-600">
                  افزودن محتوای جدید به وبسایت
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-6">
            {/* Main Form */}
            <div className="lg:w-3/4">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                  <FaFileAlt className="text-blue-600" size={24} />
                  <h2 className="text-xl font-semibold text-gray-800">
                    فرم ایجاد پست
                  </h2>
                </div>

                <div className="space-y-6">
                  {/* Input Fields */}
                  {/* Input Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {inputFields.map(
                      ({
                        label,
                        value,
                        onChange,
                        placeholder,
                        icon: Icon,
                        required,
                        seoValidation,
                        seoStatus,
                        currentLength,
                        optimalRange,
                      }) => (
                        <div key={label} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="block text-sm font-medium text-gray-700">
                              {label}{" "}
                              {required && (
                                <span className="text-red-500">*</span>
                              )}
                            </label>

                            {/* SEO Validation Indicator - Beside the title */}
                            {seoValidation && (
                              <SeoStatusInline
                                status={seoStatus!}
                                currentLength={currentLength!}
                                optimalRange={optimalRange!}
                              />
                            )}
                          </div>
                          <div className="relative">
                            <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                              <Icon size={18} />
                            </div>
                            <Input
                              name={label}
                              value={value}
                              onChange={(e) => onChange(e.target.value)}
                              type="text"
                              placeholder={placeholder}
                              className="w-full pr-10 pl-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                            />
                          </div>
                        </div>
                      )
                    )}
                  </div>

                  {/* Description Fields */}
                  <div className="grid grid-cols-1 gap-6">
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">
                        <FaFileAlt
                          className="inline ml-1 text-gray-400"
                          size={16}
                        />
                        توضیحات پست
                      </label>
                      <textarea
                        placeholder="توضیحات پست را وارد کنید..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={4}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 resize-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-sm font-medium text-gray-700">
                          <FaSearch
                            className="inline ml-1 text-gray-400"
                            size={16}
                          />
                          توضیحات سئو
                        </label>

                        {/* SEO Description Validation */}
                        <SeoStatusInline
                          status={seoDescriptionStatus}
                          currentLength={seoDescriptionLength}
                          optimalRange="۱۶۰"
                        />
                      </div>
                      <textarea
                        placeholder="توضیحات سئو را وارد کنید (۱۵۰-۱۶۰ کاراکتر)..."
                        value={seoDescription}
                        onChange={(e) =>
                          handleSeoDescriptionChange(e.target.value)
                        }
                        rows={3}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 resize-none"
                      />
                    </div>
                  </div>

                  {/* Switch Options */}
                  <div className="bg-gray-50 rounded-2xl p-6">
                    <label className="block text-sm font-medium text-gray-700 mb-4">
                      تنظیمات پست
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      {switchOptions.map(
                        ({ label, checked, setter, icon: Icon }) => (
                          <label
                            key={label}
                            className="flex items-center gap-3 cursor-pointer select-none p-3 rounded-lg hover:bg-white transition-colors duration-200"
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
                            <div className="flex items-center gap-2">
                              <Icon className="text-gray-600 text-sm" />
                              <span className="text-gray-700 font-medium text-sm">
                                {label}
                              </span>
                            </div>
                          </label>
                        )
                      )}
                    </div>
                  </div>

                  {/* Content Editor */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      محتوا
                    </label>
                    <div className="rounded-xl overflow-hidden">
                      <TiptapEditor value={content} onChange={setContent} />
                    </div>
                  </div>

                  {/* FAQ Section */}
                  <PostFaqsComponent
                    faqs={faqs}
                    onFaqsChange={handleFaqsChange}
                    editable={true}
                  />

                  {/* Tags Section */}
                  <div className="space-y-4">
                    <label className=" text-sm font-medium text-gray-700 flex items-center gap-2">
                      <FaTag className="text-gray-400" />
                      تگ‌ها
                    </label>

                    {/* Recommended Tag Button */}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleAddRecommendedTag}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                          tags.some(
                            (t) => t.name === recommendedTag && t.type === "tag"
                          )
                            ? "bg-blue-600 text-white shadow-sm"
                            : "bg-blue-100 text-blue-700 hover:bg-blue-200"
                        }`}
                      >
                        {tags.some(
                          (t) => t.name === recommendedTag && t.type === "tag"
                        ) && <FaCheckCircle className="text-sm" />}
                        {recommendedTag}
                      </button>
                    </div>

                    {/* Tag Input */}
                    <div className="relative">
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
                        className="w-full px-4 py-3 pr-10 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      />
                      {suggestions.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-40 overflow-y-auto">
                          {suggestions.map((s) => (
                            <div
                              key={s.id + s.type}
                              className="p-3 cursor-pointer hover:bg-gray-50 flex justify-between items-center transition-colors duration-200"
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
                              <span className="text-sm">{s.name}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Selected Tags */}
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag, index) => (
                        <span
                          key={index}
                          className="bg-blue-50 text-blue-700 px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-2 border border-blue-200"
                        >
                          {tag.name}

                          <button
                            type="button"
                            onClick={() =>
                              setTags(tags.filter((_, i) => i !== index))
                            }
                            className="text-red-500 hover:text-red-700 transition-colors duration-200"
                          >
                            <FaTimes className="text-xs" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-end gap-4 pt-4 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => router.push("/posts")}
                      className="flex items-center gap-2 px-6 py-3 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 transition-all duration-200 font-medium"
                    >
                      <FaArrowLeft />
                      بازگشت به لیست
                    </button>
                    <button
                      onClick={handleSubmit}
                      disabled={loading}
                      className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <FaSave />
                      {loading ? "در حال ذخیره..." : "ذخیره پست"}
                    </button>
                  </div>

                  {/* Error Status Message */}
                  {status && (
                    <div className="p-4 rounded-xl bg-red-50 text-red-700 border border-red-200">
                      {status}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Sidebar - Rest of your sidebar code remains the same */}
            <div className="lg:w-1/4 space-y-6">
              {/* Media Section */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <FaImage className="text-blue-600" />
                  رسانه شاخص
                </h3>

                <div className="space-y-4">
                  {/* Image */}
                  {imageUrl && (
                    <div className="relative group bg-white rounded-xl border-2 border-gray-100 p-4 transition-all duration-200">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center">
                          <FaImage className="text-blue-600 text-xs" />
                        </div>
                        <span className="text-sm font-medium text-gray-700">
                          تصویر اصلی
                        </span>
                      </div>
                      <div className="relative aspect-[5/3] bg-gray-100 rounded-lg overflow-hidden">
                        <Image
                          src={imageUrl}
                          alt="تصویر شاخص پست"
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
                          className="text-red-500 hover:text-red-700 text-xs bg-red-50 px-2 py-1 rounded-md transition-colors"
                        >
                          <FaTimes className="text-xs" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Video */}
                  {videoUrl && (
                    <div className="relative group bg-white rounded-xl border-2 border-gray-100 p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center">
                          <FaVideo className="text-purple-600 text-xs" />
                        </div>
                        <span className="text-sm font-medium text-gray-700">
                          ویدیوی اصلی
                        </span>
                      </div>
                      <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
                        <video
                          src={videoUrl}
                          className="w-full h-full object-cover"
                          controls
                          controlsList="nodownload"
                        >
                          مرورگر شما از نمایش ویدیو پشتیبانی نمی‌کند.
                        </video>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <p className="text-xs text-gray-500 truncate flex-1 mr-2">
                          {videoUrl.split("/").pop()}
                        </p>
                        <button
                          type="button"
                          onClick={() => setVideoUrl("")}
                          className="text-red-500 hover:text-red-700 text-xs bg-red-50 px-2 py-1 rounded-md transition-colors"
                        >
                          <FaTimes className="text-xs" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Empty State */}
                  {!imageUrl && !videoUrl && (
                    <div className="text-center py-8 px-4 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50">
                      <FaImage className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-500 text-sm">
                        رسانه شاخصی وجود ندارد
                      </p>
                    </div>
                  )}
                </div>

                {/* Media selection buttons */}
                <div className="space-y-2 mt-4">
                  <button
                    type="button"
                    onClick={() => openMediaModal("image")}
                    className="w-full flex items-center justify-center gap-2 bg-blue-50 text-blue-700 px-3 py-3 rounded-xl text-sm font-medium hover:bg-blue-100 transition-all duration-200"
                  >
                    <FaImage className="text-sm" />
                    انتخاب تصویر شاخص
                  </button>

                  <button
                    type="button"
                    onClick={() => openMediaModal("video")}
                    className="w-full flex items-center justify-center gap-2 bg-purple-50 text-purple-700 px-3 py-3 rounded-xl text-sm font-medium hover:bg-purple-100 transition-all duration-200"
                  >
                    <FaVideo className="text-sm" />
                    انتخاب ویدیوی شاخص
                  </button>
                </div>

                {/* Image Alt Input */}
                <div className="mt-4 space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    توضیح تصویر (Alt Text)
                  </label>
                  <input
                    type="text"
                    value={imageAlt}
                    onChange={(e) => setImageAlt(e.target.value)}
                    placeholder="توضیح تصویر را وارد کنید..."
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 text-sm"
                  />
                </div>
              </div>

              {/* Category Section */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <FaFolder className="text-blue-600" />
                  دسته‌بندی
                </h3>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      دسته‌بندی اصلی
                    </label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 text-sm"
                    >
                      <option value="">انتخاب دسته‌بندی</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      دسته‌بندی محصولات مرتبط
                    </label>
                    <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-xl p-3 bg-gray-50/50 space-y-2">
                      {productCategories.map((cat) => (
                        <label
                          key={cat.id}
                          className="flex items-center gap-2 p-2 rounded-lg hover:bg-white transition-colors duration-200 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            value={cat.id}
                            checked={selectedProductCategoryIds.includes(
                              cat.id
                            )}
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
                            className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                          />
                          <span className="text-sm text-gray-700">
                            {cat.title}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Publish Settings */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <FaCalendarAlt className="text-blue-600" />
                  تنظیمات انتشار
                </h3>

                <div className="space-y-4">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowCalendar(!showCalendar)}
                      className="w-full flex items-center justify-between px-4 py-3 border border-gray-200 rounded-xl text-right bg-gray-50/50 hover:bg-gray-100 transition-all duration-200"
                    >
                      <span className="text-sm text-gray-700">
                        {publishDate
                          ? new Date(publishDate).toLocaleString("fa-IR")
                          : "انتخاب تاریخ انتشار"}
                      </span>
                      <FaCalendarAlt className="text-gray-400" />
                    </button>

                    {showCalendar && (
                      <div className="absolute top-full left-0 right-0 z-10 mt-2 bg-white border border-gray-200 rounded-xl shadow-lg p-4">
                        <Calendar
                          value={tempDate}
                          onChange={(date: any) =>
                            setTempDate(date ? new Date(date) : null)
                          }
                          calendar={persian}
                          locale={persian_fa}
                          format="YYYY/MM/DD HH:mm"
                          plugins={[<TimePicker position="bottom" />]}
                          minDate={new Date()}
                        />
                        <div className="flex gap-2 mt-3 pt-3 border-t border-gray-200">
                          <button
                            type="button"
                            onClick={() => {
                              setPublishDate(null);
                              setShowCalendar(false);
                            }}
                            className="flex-1 px-3 py-2 bg-red-50 text-red-600 text-sm font-medium rounded-lg hover:bg-red-100 transition-colors duration-200"
                          >
                            حذف
                          </button>
                          <button
                            type="button"
                            onClick={handleConfirm}
                            className="flex-1 px-3 py-2 bg-blue-50 text-blue-600 text-sm font-medium rounded-lg hover:bg-blue-100 transition-colors duration-200"
                          >
                            تأیید
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {publishDate && (
                    <p className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg">
                      زمان انتشار:{" "}
                      {new Date(publishDate).toLocaleString("fa-IR")}
                    </p>
                  )}

                  <div className="space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-50 transition-colors duration-200">
                      <input
                        type="radio"
                        name="postStatus"
                        checked={postStatus === "draft"}
                        onChange={() => {
                          setPostStatus("draft");
                          setPublishDate(null);
                        }}
                        className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">پیش نویس</span>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-50 transition-colors duration-200">
                      <input
                        type="radio"
                        name="postStatus"
                        checked={postStatus === "published"}
                        onChange={() => {
                          setPostStatus("published");
                          setPublishDate(null);
                        }}
                        className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">منتشر شده</span>
                    </label>
                  </div>

                  <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-50 transition-colors duration-200">
                    <input
                      type="checkbox"
                      checked={isIndexed}
                      onChange={(e) => setIsIndexed(e.target.checked)}
                      className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <FaGlobe className="text-gray-400 text-sm" />
                    <span className="text-sm text-gray-700">
                      اجازه ایندکس توسط موتورهای جستجو
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Media Modal */}
        {isMediaModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-6xl h-[90vh] overflow-hidden flex flex-col">
              <div className="flex-shrink-0 flex justify-between items-center p-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">
                  {modalMode === "image"
                    ? "انتخاب تصویر شاخص"
                    : "انتخاب ویدیوی شاخص"}
                </h3>
                <button
                  onClick={() => setIsMediaModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors duration-200 p-2 rounded-lg hover:bg-gray-100"
                >
                  <FaTimes className="text-xl" />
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

        {/* Success Modal */}
        {showSuccessModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 text-center">
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <FaCheckCircle className="text-green-600 text-2xl" />
                </div>
              </div>

              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                موفقیت آمیز!
              </h3>

              <p className="text-gray-600 mb-6">پست جدید با موفقیت ایجاد شد.</p>

              <button
                onClick={handleSuccessModalClose}
                className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium"
              >
                بازگشت به لیست پست‌ها
              </button>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
