import React, { useEffect, useState } from "react";
import AdminLayout from "@/layout/AdminLayout";
import Input from "@/components/form/input/InputField";
import ComponentCard from "@/components/common/ComponentCard";
import ImageSelector from "@/components/uppy/imageselector";
import TiptapEditor from "../../components/form/editor";
import Label from "@/components/form/Label";
import { useRouter } from "next/router";
import { Calendar } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import TimePicker from "react-multi-date-picker/plugins/time_picker";
import Image from "next/image";
import {
  FaPlus,
  FaTrash,
  FaCalendar,
  FaImage,
  FaVideo,
  FaImages,
  FaSave,
  FaBox,
  FaTag,
  FaList,
  FaFileAlt,
  FaClock,
  FaMinus,
  FaCheck,
} from "react-icons/fa";

type AttributeValue = { id: string; value: string };
type Attribute = { id: string; name: string; values: AttributeValue[] };
type Category = {
  id: string;
  title: string;
  attributes: {
    id: string;
    name: string;
    values: { id: string; value: string }[];
  }[];
};
type SelectedMedia = {
  id: string;
  url: string;
  type: "image" | "video";
};

type Variant = {
  attributeValueIds: string[];
  price: number | "";
  stock: number | "";
};
export type ProductInputField = {
  id: string;
  label: string;
  placeholder?: string;
  fieldType: "text" | "textarea" | "number" | "url" | "select";
  required: "required" | "optional";
};
export type ProductInputFieldInput = {
  id?: string;
  label: string;
  placeholder?: string;
  fieldType: "text" | "textarea" | "number" | "url" | "select";
  required: "required" | "optional";
};

type Faq = {
  id?: string;
  question: string;
  answer: string;
};

// FAQ Component
function ProductFaqsComponent({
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

export default function AddProduct() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [productSlug, setProductSlug] = useState("");
  const [status, setStatus] = useState<"draft" | "published" | "scheduled">(
    "draft"
  );
  const [slug, setSlug] = useState("");
  const [selectedAttrValues, setSelectedAttrValues] = useState<
    Record<string, Set<string>>
  >({});
  const [variants, setVariants] = useState<Variant[]>([]);
  const [defaultVariantPrice, setDefaultVariantPrice] = useState<number | "">(
    ""
  );
  const [defaultVariantStock, setDefaultVariantStock] = useState<number | "">(
    ""
  );

  // FAQ State
  const [faqs, setFaqs] = useState<Faq[]>([]);

  // Media states
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"image" | "video" | "gallery">(
    "image"
  );
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [imageUrl, setImageUrl] = useState<string>("");
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);

  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string>("");
  const [selectedImages, setSelectedImages] = useState<
    { id: string; url: string; type: "image" | "video" }[]
  >([]);

  // General page state
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Calendar
  const [publishDate, setPublishDate] = useState<Date | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [tempDate, setTempDate] = useState<Date | null>(null);

  // Input fields
  const [inputFields, setInputFields] = useState<ProductInputFieldInput[]>([]);

  // SEO Validation states
  const [seoTitleLength, setSeoTitleLength] = useState(0);
  const [seoDescriptionLength, setSeoDescriptionLength] = useState(0);
  const [seoTitleStatus, setSeoTitleStatus] = useState<
    "optimal" | "short" | "long" | "empty"
  >("empty");
  const [seoDescriptionStatus, setSeoDescriptionStatus] = useState<
    "optimal" | "short" | "long" | "empty"
  >("empty");
  // SEO Validation Functions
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
          return { color: "text-green-600", icon: FaCheck, message: "مناسب" };
        case "short":
          return { color: "text-yellow-600", icon: FaMinus, message: "کوتاه" };
        case "long":
          return { color: "text-red-600", icon: FaMinus, message: "طولانی" };
        default:
          return { color: "text-gray-600", icon: FaMinus, message: "خالی" };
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

  // FAQ Functions
  const handleFaqsChange = (newFaqs: Faq[]) => {
    setFaqs(newFaqs);
  };

  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  useEffect(() => {
    fetch("/api/product-test/categories")
      .then((res) => res.json())
      .then((data) => {
        setCategories(data.categories ?? data ?? []);
      });
  }, []);

  function cartesian(arrays: string[][]): string[][] {
    return arrays.reduce((a, b) => a.flatMap((d) => b.map((e) => [...d, e])), [
      [],
    ] as string[][]);
  }

  useEffect(() => {
    if (!selectedCategoryId) return setVariants([]);

    const attrValuesArrays = Object.values(selectedAttrValues)
      .map((set) => Array.from(set))
      .filter((arr) => arr.length > 0);

    if (attrValuesArrays.length === 0) {
      setVariants([]);
      return;
    }

    const combos = cartesian(attrValuesArrays);

    setVariants((prevVariants) => {
      const updated: Variant[] = combos.map((combo) => {
        const existing = prevVariants.find(
          (v) => JSON.stringify(v.attributeValueIds) === JSON.stringify(combo)
        );

        return (
          existing || {
            attributeValueIds: combo,
            price:
              defaultVariantPrice !== "" ? Number(defaultVariantPrice) : "",
            stock:
              defaultVariantStock !== "" ? Number(defaultVariantStock) : "",
          }
        );
      });

      return updated;
    });
  }, [selectedAttrValues, defaultVariantPrice, defaultVariantStock]);

  function toggleAttrValue(attrId: string, valId: string) {
    setSelectedAttrValues((prev) => {
      const currentSet = new Set(prev[attrId] ?? []);
      if (currentSet.has(valId)) {
        currentSet.delete(valId);
      } else {
        currentSet.add(valId);
      }
      return {
        ...prev,
        [attrId]: new Set(currentSet),
      };
    });
  }

  function updateVariantField(
    index: number,
    field: "price" | "stock",
    value: string
  ) {
    setVariants((prev) => {
      const updated = [...prev];
      updated[index][field] = value === "" ? "" : Number(value);
      return updated;
    });
  }

  useEffect(() => {
    setVariants((prev) =>
      prev.map((v) => ({
        ...v,
        price: defaultVariantPrice === "" ? v.price : defaultVariantPrice,
        stock: defaultVariantStock === "" ? v.stock : defaultVariantStock,
      }))
    );
  }, [defaultVariantPrice, defaultVariantStock]);

  const isPastDate = (date: Date) => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return date < now;
  };

  const handleConfirmDate = () => {
    if (tempDate && !isPastDate(tempDate)) {
      setPublishDate(tempDate);
      setStatus("scheduled");
    }
    setShowCalendar(false);
  };

  // Images
  useEffect(() => {
    async function fetchFolders() {
      try {
        const res = await fetch("/api/folders");
        if (res.ok) {
          const data = await res.json();
          if (data.folders?.length) {
            setFolders(data.folders);
            setSelectedFolder(data.folders[0]);
          }
        }
      } catch (e) {
        console.error("Failed to fetch folders", e);
      }
    }
    fetchFolders();
  }, []);

  const openMediaModal = (mode: "image" | "video" | "gallery") => {
    setModalMode(mode);
    setSelectedImages([]);
    setIsMediaModalOpen(true);
  };

  const handleMediaConfirm = (
    selected: { id: string; url: string; type: "image" | "video" }[]
  ) => {
    if (selected.length === 0) {
      setIsMediaModalOpen(false);
      return;
    }

    switch (modalMode) {
      case "image":
        const image = selected.find((item) => item.type === "image");
        if (image) {
          setImageUrl(image.url);
        }
        break;
      case "video":
        const video = selected.find((item) => item.type === "video");
        if (video) {
          setVideoUrl(video.url);
        }
        break;
      case "gallery":
        const urls = selected.map((item) => item.url);
        setGalleryUrls(urls);
        break;
    }

    setIsMediaModalOpen(false);
  };

  const removeFromGallery = (url: string) => {
    setGalleryUrls((prev) => prev.filter((gUrl) => gUrl !== url));
  };

  async function submitProduct() {
    if (!title.trim()) return alert("عنوان را وارد کنید");
    if (!selectedCategoryId) return alert("دسته بندی انتخاب کنید");
    let finalVariants: Variant[] = [];

    if (variants.length > 0) {
      if (variants.some((v) => v.price === "" || v.stock === "")) {
        return alert("قیمت و موجودی همه وریانت‌ها را وارد کنید");
      }
      finalVariants = variants.map((v) => ({
        attributeValueIds: v.attributeValueIds,
        price: Number(v.price),
        stock: Number(v.stock),
      }));
    } else if (selectedCategory?.title === "بدون دسته بندی") {
      finalVariants = [
        {
          attributeValueIds: [],
          price: defaultVariantPrice === "" ? 0 : Number(defaultVariantPrice),
          stock: defaultVariantStock === "" ? 0 : Number(defaultVariantStock),
        },
      ];
    } else {
      return alert("برای این دسته‌بندی وریانت ایجاد نشده است");
    }

    const productData: any = {
      title,
      slug: slug || title.toLowerCase().replace(/\s+/g, "-"),
      description,
      content,
      seoTitle,
      seoDescription,
      status,
      publishDate:
        status === "scheduled" && publishDate
          ? publishDate.toISOString()
          : null,
      categoryId: selectedCategoryId,
      imageUrl,
      videoUrl,
      galleryUrls,
      variants: finalVariants,
      initialStocks: finalVariants.map((v) => v.stock),
      inputFields,
      faqs: faqs.filter((faq) => faq.question.trim() && faq.answer.trim()), // Only include valid FAQs
    };

    try {
      const res = await fetch("/api/product-test/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: productData }),
      });
      if (!res.ok) throw new Error(await res.text());

      setMessage("محصول جدید با موفقیت اضافه شد! انتقال به صفحه اصلی...");

      // Reset form
      setTitle("");
      setSlug("");
      setDescription("");
      setStatus("draft");
      setContent("");
      setSelectedCategoryId("");
      setSelectedAttrValues({});
      setVariants([]);
      setDefaultVariantPrice("");
      setDefaultVariantStock("");
      setFaqs([]);
    } catch (err: any) {
      alert("Error adding product: " + err.message);
    }
  }

  const selectedCategory = categories.find(
    (cat) => cat.id === selectedCategoryId
  );

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-50/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header Section */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  افزودن محصول جدید
                </h1>
                <p className="mt-2 text-sm text-gray-600">
                  ایجاد و مدیریت محصولات فروشگاه
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-6">
            {/* Main Content */}
            <div className="w-full lg:w-2/3 space-y-6">
              <ComponentCard title="اطلاعات اصلی محصول">
                <div className="space-y-6">
                  {/* Basic inputs */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-2">
                        عنوان محصول
                      </Label>
                      <Input
                        name="title"
                        onChange={(e) => setTitle(e.target.value)}
                        type="text"
                        placeholder="عنوان محصول را وارد کنید"
                        className="w-full"
                      />
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-2">
                        آدرس صفحه
                      </Label>
                      <Input
                        name="slug"
                        onChange={(e) => setSlug(e.target.value)}
                        type="text"
                        placeholder="آدرس صفحه محصول"
                        className="w-full"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label className="block text-sm font-medium text-gray-700">
                          عنوان سئو
                        </Label>
                        <SeoStatusInline
                          status={seoTitleStatus}
                          currentLength={seoTitleLength}
                          optimalRange="۶۰"
                        />
                      </div>
                      <Input
                        type="text"
                        onChange={(e) => handleSeoTitleChange(e.target.value)}
                        placeholder="عنوان سئو محصول (۵۰-۶۰ کاراکتر)"
                        className="w-full"
                      />
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-2">
                        دسته بندی
                      </Label>
                      <select
                        value={selectedCategoryId}
                        onChange={(e) => setSelectedCategoryId(e.target.value)}
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                      >
                        <option value="">انتخاب دسته بندی</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <Label className="block text-sm font-medium text-gray-700 mb-2">
                      توضیحات کوتاه
                    </Label>
                    <textarea
                      placeholder="توضیحات کوتاه محصول"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={3}
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label className="block text-sm font-medium text-gray-700">
                        توضیحات سئو
                      </Label>
                      <SeoStatusInline
                        status={seoDescriptionStatus}
                        currentLength={seoDescriptionLength}
                        optimalRange="۱۶۰"
                      />
                    </div>
                    <textarea
                      placeholder="توضیحات سئو محصول (۱۵۰-۱۶۰ کاراکتر)"
                      value={seoDescription}
                      onChange={(e) =>
                        handleSeoDescriptionChange(e.target.value)
                      }
                      rows={3}
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    />
                  </div>
                </div>
              </ComponentCard>

              {/* Attributes Section */}
              {selectedCategory && (
                <ComponentCard title="ویژگی‌ها و متغیرها">
                  <div className="space-y-6">
                    {selectedCategory.attributes.map((attr) => (
                      <div
                        key={attr.id}
                        className="border-b border-gray-100 pb-6 last:border-b-0"
                      >
                        <p className="font-semibold text-gray-700 mb-4 text-lg">
                          {attr.name}
                        </p>
                        <div className="flex flex-wrap gap-3">
                          {attr.values.map((val) => (
                            <label
                              key={val.id}
                              className="inline-flex items-center space-x-2 cursor-pointer select-none bg-gray-50 px-4 py-2 rounded-xl hover:bg-gray-100 transition-colors"
                            >
                              <input
                                type="checkbox"
                                checked={
                                  selectedAttrValues[attr.id]?.has(val.id) ||
                                  false
                                }
                                onChange={() =>
                                  toggleAttrValue(attr.id, val.id)
                                }
                                className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                              />
                              <span className="text-gray-700">{val.value}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </ComponentCard>
              )}

              {/* Default Price and Stock */}
              {(selectedCategory?.title === "بدون دسته بندی" ||
                variants.length > 0) && (
                <ComponentCard title="قیمت و موجودی پایه">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-2">
                        قیمت پایه (تومان)
                      </Label>
                      <Input
                        type="number"
                        value={defaultVariantPrice}
                        onChange={(e) =>
                          setDefaultVariantPrice(
                            e.target.value === "" ? "" : Number(e.target.value)
                          )
                        }
                        placeholder="قیمت پایه"
                        className="w-full"
                      />
                      {defaultVariantPrice !== "" && (
                        <p className="mt-2 text-sm text-green-600">
                          قیمت: {defaultVariantPrice.toLocaleString()} تومان
                        </p>
                      )}
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-2">
                        موجودی پایه
                      </Label>
                      <Input
                        type="number"
                        value={defaultVariantStock}
                        onChange={(e) =>
                          setDefaultVariantStock(
                            e.target.value === "" ? "" : Number(e.target.value)
                          )
                        }
                        placeholder="موجودی پایه"
                        className="w-full"
                      />
                    </div>
                  </div>
                </ComponentCard>
              )}

              {/* Variants Table */}
              {variants.length > 0 && (
                <ComponentCard title="مدیریت واریانت‌ها">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="bg-gray-50">
                          <th className="border border-gray-200 px-4 py-3 text-right font-semibold text-gray-700">
                            ترکیب
                          </th>
                          <th className="border border-gray-200 px-4 py-3 text-center font-semibold text-gray-700">
                            قیمت (تومان)
                          </th>
                          <th className="border border-gray-200 px-4 py-3 text-center font-semibold text-gray-700">
                            موجودی
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {variants.map((v, i) => {
                          const labels = v.attributeValueIds.map((valId) => {
                            for (const attr of selectedCategory?.attributes ||
                              []) {
                              const val = attr.values.find(
                                (v) => v.id === valId
                              );
                              if (val) return `${attr.name}: ${val.value}`;
                            }
                            return "";
                          });
                          return (
                            <tr
                              key={i}
                              className="hover:bg-gray-50 transition-colors"
                            >
                              <td className="border border-gray-200 px-4 py-3 text-right text-sm text-gray-600">
                                {labels.join(" - ")}
                              </td>
                              <td className="border border-gray-200 px-4 py-2">
                                <input
                                  type="number"
                                  value={v.price}
                                  onChange={(e) =>
                                    updateVariantField(
                                      i,
                                      "price",
                                      e.target.value
                                    )
                                  }
                                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  placeholder="قیمت"
                                />
                              </td>
                              <td className="border border-gray-200 px-4 py-2">
                                <input
                                  type="number"
                                  value={v.stock}
                                  onChange={(e) =>
                                    updateVariantField(
                                      i,
                                      "stock",
                                      e.target.value
                                    )
                                  }
                                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  placeholder="موجودی"
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </ComponentCard>
              )}

              {/* Content Editor */}
              <ComponentCard title="محتوا محصول">
                <TiptapEditor value={content} onChange={setContent} />
              </ComponentCard>

              {/* FAQ Section */}
              <ProductFaqsComponent
                faqs={faqs}
                onFaqsChange={handleFaqsChange}
                editable={true}
              />
            </div>

            {/* Sidebar */}
            <div className="w-full lg:w-1/3 space-y-6">
              {/* Media Gallery Section */}
              <ComponentCard title="مدیریت رسانه">
                <div className="space-y-4">
                  {/* Current Selections */}
                  <div className="space-y-4">
                    {/* Main Image */}
                    {imageUrl && (
                      <div className="bg-white rounded-xl border border-gray-200 p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <FaImage className="text-blue-500 text-sm" />
                          <span className="text-sm font-medium text-gray-700">
                            تصویر شاخص
                          </span>
                        </div>
                        <div className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden">
                          <Image
                            src={imageUrl}
                            alt="تصویر شاخص محصول"
                            fill
                            className="object-cover"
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
                    )}

                    {/* Main Video */}
                    {videoUrl && (
                      <div className="bg-white rounded-xl border border-gray-200 p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <FaVideo className="text-purple-500 text-sm" />
                          <span className="text-sm font-medium text-gray-700">
                            ویدیوی شاخص
                          </span>
                        </div>
                        <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
                          <video
                            src={videoUrl}
                            className="w-full h-full object-cover"
                            controls
                            controlsList="nodownload"
                          />
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <p className="text-xs text-gray-500 truncate flex-1 mr-2">
                            {videoUrl.split("/").pop()}
                          </p>
                          <button
                            type="button"
                            onClick={() => setVideoUrl("")}
                            className="text-red-500 hover:text-red-700 text-xs bg-red-50 px-2 py-1 rounded-lg transition-colors"
                          >
                            حذف
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Gallery Preview */}
                  {galleryUrls.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <FaImages className="text-green-500 text-sm" />
                        <span className="text-sm font-medium text-gray-700">
                          گالری ({galleryUrls.length})
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                        {galleryUrls.map((url, index) => (
                          <div
                            key={index}
                            className="relative aspect-square rounded-lg overflow-hidden border border-gray-200"
                          >
                            {url.endsWith(".mp4") ||
                            url.endsWith(".webm") ||
                            url.endsWith(".avi") ||
                            url.endsWith(".mov") ? (
                              <video
                                src={url}
                                className="w-full h-full object-cover"
                                muted
                              />
                            ) : (
                              <Image
                                src={url}
                                alt=""
                                fill
                                className="object-cover"
                              />
                            )}
                            <button
                              type="button"
                              onClick={() => removeFromGallery(url)}
                              className="absolute top-1 left-1 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-xs"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Media Selection Buttons */}
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => openMediaModal("image")}
                      className="w-full flex items-center justify-center gap-2 bg-blue-50 text-blue-700 px-4 py-3 rounded-xl hover:bg-blue-100 transition-colors font-medium"
                    >
                      <FaImage className="text-sm" />
                      انتخاب تصویر شاخص
                    </button>
                    <button
                      type="button"
                      onClick={() => openMediaModal("video")}
                      className="w-full flex items-center justify-center gap-2 bg-purple-50 text-purple-700 px-4 py-3 rounded-xl hover:bg-purple-100 transition-colors font-medium"
                    >
                      <FaVideo className="text-sm" />
                      انتخاب ویدیوی شاخص
                    </button>
                    <button
                      type="button"
                      onClick={() => openMediaModal("gallery")}
                      className="w-full flex items-center justify-center gap-2 bg-green-50 text-green-700 px-4 py-3 rounded-xl hover:bg-green-100 transition-colors font-medium"
                    >
                      <FaImages className="text-sm" />
                      مدیریت گالری
                    </button>
                  </div>
                </div>
              </ComponentCard>

              {/* Custom Fields */}
              <ComponentCard title="فیلدهای سفارشی">
                <div className="space-y-4">
                  {inputFields.map((field, index) => (
                    <div
                      key={field.id || index}
                      className="bg-gray-50 rounded-xl p-4 space-y-3"
                    >
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder="عنوان فیلد"
                          value={field.label}
                          onChange={(e) =>
                            setInputFields((prev) => {
                              const updated = [...prev];
                              updated[index].label = e.target.value;
                              return updated;
                            })
                          }
                          className="flex-1"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setInputFields((prev) =>
                              prev.filter((_, i) => i !== index)
                            )
                          }
                          className="text-red-500 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 transition-colors"
                        >
                          <FaTrash className="text-sm" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={field.fieldType}
                          onChange={(e) =>
                            setInputFields((prev) => {
                              const updated = [...prev];
                              updated[index].fieldType = e.target
                                .value as ProductInputFieldInput["fieldType"];
                              return updated;
                            })
                          }
                          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="text">متنی</option>
                          <option value="textarea">متن بلند</option>
                          <option value="number">عددی</option>
                          <option value="url">لینک</option>
                          <option value="select">انتخابی</option>
                        </select>
                        <select
                          value={field.required}
                          onChange={(e) =>
                            setInputFields((prev) => {
                              const updated = [...prev];
                              updated[index].required = e.target.value as
                                | "required"
                                | "optional";
                              return updated;
                            })
                          }
                          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="required">الزامی</option>
                          <option value="optional">اختیاری</option>
                        </select>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setInputFields((prev) => [
                        ...prev,
                        { label: "", fieldType: "text", required: "optional" },
                      ])
                    }
                    className="w-full flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-4 py-3 rounded-xl hover:bg-gray-200 transition-colors font-medium"
                  >
                    <FaPlus className="text-sm" />
                    افزودن فیلد جدید
                  </button>
                </div>
              </ComponentCard>

              {/* Publish Settings */}
              <ComponentCard title="تنظیمات انتشار">
                <div className="space-y-4">
                  <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      زمان انتشار
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowCalendar(!showCalendar)}
                      className="w-full flex items-center justify-between p-3 border border-gray-300 rounded-xl text-right bg-white hover:bg-gray-50 transition-colors"
                    >
                      <span>
                        {publishDate
                          ? new Date(publishDate).toLocaleString("fa-IR")
                          : "انتخاب تاریخ انتشار"}
                      </span>
                      <FaCalendar className="text-gray-400" />
                    </button>
                    {showCalendar && (
                      <div className="absolute top-full left-0 right-0 z-10 mt-2 bg-white rounded-xl shadow-lg border border-gray-200">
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
                        <div className="flex border-t divide-x">
                          <button
                            type="button"
                            onClick={() => {
                              setPublishDate(null);
                              setStatus("draft");
                              setShowCalendar(false);
                            }}
                            className="flex-1 p-3 text-red-600 text-sm font-medium hover:bg-gray-50 rounded-bl-xl"
                          >
                            حذف
                          </button>
                          <button
                            type="button"
                            onClick={handleConfirmDate}
                            className="flex-1 p-3 text-green-600 text-sm font-medium hover:bg-gray-50 rounded-br-xl"
                          >
                            تأیید
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer select-none p-3 rounded-xl hover:bg-gray-50 transition-colors">
                      <input
                        type="radio"
                        name="status"
                        checked={status === "draft"}
                        onChange={() => {
                          setStatus("draft");
                          setPublishDate(null);
                        }}
                        className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex items-center gap-2">
                        <FaFileAlt className="text-gray-400 text-sm" />
                        <span className="text-gray-700">پیش نویس</span>
                      </div>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer select-none p-3 rounded-xl hover:bg-gray-50 transition-colors">
                      <input
                        type="radio"
                        name="status"
                        checked={status === "published"}
                        onChange={() => {
                          setStatus("published");
                          setPublishDate(null);
                        }}
                        className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex items-center gap-2">
                        <FaBox className="text-green-400 text-sm" />
                        <span className="text-gray-700">منتشر شده</span>
                      </div>
                    </label>

                    {publishDate && (
                      <div className="flex items-center gap-2 text-sm text-blue-600 bg-blue-50 px-3 py-2 rounded-lg">
                        <FaClock className="text-sm" />
                        <span>
                          زمان‌بندی شده:{" "}
                          {new Date(publishDate).toLocaleString("fa-IR")}
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={submitProduct}
                    className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-xl shadow-sm hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium"
                  >
                    <FaSave className="text-sm" />
                    ذخیره محصول
                  </button>
                </div>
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
          <div className="p-4 rounded-xl bg-green-50 border border-blue-200 text-green-800 shadow-lg animate-in fade-in-0 slide-in-from-right-10 duration-300">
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
                {modalMode === "gallery" && "انتخاب تصاویر و ویدیوهای گالری"}
                {modalMode === "image" && "انتخاب تصویر شاخص"}
                {modalMode === "video" && "انتخاب ویدیوی شاخص"}
              </h3>
              <button
                onClick={() => setIsMediaModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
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
                multiple={modalMode === "gallery"}
                onConfirm={handleMediaConfirm}
              />
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
