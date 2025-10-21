"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import AdminLayout from "../../../layout/AdminLayout";
import TiptapEditor from "../../../components/form/editor";
import Label from "@/components/form/Label";
import ComponentCard from "@/components/common/ComponentCard";
import MessageModal from "@/components/ui/MessageModal";
import { Calendar } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import TimePicker from "react-multi-date-picker/plugins/time_picker";
import ImageSelector from "@/components/uppy/imageselector";
import Image from "next/image";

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

export default function EditPost() {
  const router = useRouter();
  const postId = router.query.id as string;

  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<string | null>(null);
  const [showMessage, setShowMessage] = useState(false);

  // Form states
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [description, setDescription] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState(""); // Added videoUrl
  const [imageAlt, setImageAlt] = useState("");
  const [canonical, setCanonical] = useState("");
  const [content, setContent] = useState("");
  const [isSlider, setIsSlider] = useState(false);
  const [isFeature, setIsFeature] = useState(false);
  const [isImportant, setIsImportant] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const [isIndexed, setIsIndexed] = useState(true); // Added isIndexed
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [tags, setTags] = useState<{ id?: string; name: string }[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [currentTags, setCurrentTags] = useState<
    { id: string; name: string }[]
  >([]);
  const [suggestions, setSuggestions] = useState<
    { id: string; name: string }[]
  >([]);
  const recommendedTag = "پیشنهاد ما";

  // Post status and scheduling
  const [postStatus, setPostStatus] = useState<
    "draft" | "published" | "scheduled"
  >("draft");
  const [publishDate, setPublishDate] = useState<any>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [tempDate, setTempDate] = useState<Date | null>(null);
  const [allowScheduling, setAllowScheduling] = useState(true);

  // Modal and ImageSelector
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState("");
  const [selectedImages, setSelectedImages] = useState<SelectedMedia[]>([]);
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"image" | "video">("image");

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
      setSuggestions(data.tags || []);
    } catch (err) {
      console.error(err);
      setSuggestions([]);
    }
  };

  // fetch categories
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

    const selectedItem = selected[0]; // Only take the first selected item

    if (modalMode === "image") {
      setImageUrl(selectedItem.url);
    } else if (modalMode === "video") {
      setVideoUrl(selectedItem.url);
    }

    setIsMediaModalOpen(false);
  };

  useEffect(() => {
    if (!postId) return;

    const fetchData = async () => {
      try {
        // Fetch product categories
        const resCategories = await fetch("/api/product-categories");
        const categoriesData: ProductCategory[] = await resCategories.json();
        const filteredCategories = categoriesData.filter(
          (cat) => cat.title !== "بدون دسته بندی"
        );
        setProductCategories(filteredCategories);

        // Fetch post
        const resPost = await fetch(`/api/edit-post/${postId}`);
        const post = await resPost.json();

        if (!post.error) {
          // Set fields
          setTitle(post.title);
          setSlug(post.slug);
          setSeoTitle(post.seoTitle);
          setDescription(post.description);
          setSeoDescription(post.seoDescription);
          setImageUrl(post.imageUrl);
          setVideoUrl(post.videoUrl || ""); // Added videoUrl
          setImageAlt(post.imageAlt);
          setCanonical(post.canonical);
          setContent(post.content);
          setIsSlider(post.isSlider);
          setIsFeature(post.isFeature);
          setIsImportant(post.isImportant);
          setIsDeleted(post.isDeleted);
          setIsIndexed(post.isIndexed ?? true); // Added isIndexed
          setPostStatus(post.status);
          setCategoryId(post.category?.id || "");
          setTags(post.tags.map((t: any) => ({ id: t.id, name: t.name })));
          setCurrentTags(
            post.tags.map((t: any) => ({ id: t.id, name: t.name }))
          );
          setPublishDate(post.publishDate ? new Date(post.publishDate) : null);
          setAllowScheduling(post.status !== "published");

          // **Set selected product categories excluding "بدون دسته بندی"**
          const validIds =
            post.relatedCategories
              ?.filter((c: ProductCategory) => c.title !== "بدون دسته بندی")
              .map((c: ProductCategory) => c.id) || [];
          setSelectedProductCategoryIds(validIds);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    fetchCats();
  }, [postId]);

  // Tags
  const handleAddTag = () => {
    const newTag = tagInput.trim();
    if (newTag && !tags.some((tag) => tag.name === newTag)) {
      setTags([...tags, { name: newTag }]);
    }
    setTagInput("");
  };

  const handleRemoveTag = (index: number) =>
    setTags(tags.filter((_, i) => i !== index));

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let statusValue = postStatus;
    if (postStatus !== "published" && publishDate && !isPastDate(publishDate)) {
      statusValue = "scheduled";
    }

    const dataToUpdate = {
      title,
      slug,
      seoTitle,
      description,
      seoDescription,
      imageUrl,
      videoUrl, // Added videoUrl
      imageAlt,
      canonical,
      content,
      isIndexed, // Added isIndexed
      status: statusValue,
      isSlider,
      isFeature,
      isImportant,
      isDeleted,
      categoryId,
      tags,
      currentTags,
      publishDate: publishDate ? publishDate.toISOString() : null,
      relatedCategoryIds: selectedProductCategoryIds,
    };

    try {
      const res = await fetch(`/api/edit-post/${postId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dataToUpdate),
      });

      if (!res.ok) {
        setStatus(`❌ خطای سرور: ${res.status}`);
        setShowMessage(true);
        return;
      }

      const result = await res.json();
      if (result.error) {
        setStatus("❌ خطا در بروزرسانی پست");
      } else {
        setStatus("✅ پست بروزرسانی شد!");
        setPostStatus(statusValue);
        if (statusValue === "published") setAllowScheduling(false);
        setTimeout(() => router.push("/posts"), 1500);
      }
      setShowMessage(true);
    } catch (error) {
      console.error(error);
      setStatus("❌ خطای غیرمنتظره‌ای رخ داد");
      setShowMessage(true);
    }
  };

  // Image & folders fetch
  useEffect(() => {
    async function fetchFolders() {
      try {
        const res = await fetch("/api/folders");
        const data = await res.json();
        if (data.folders?.length) {
          setFolders(data.folders);
          setSelectedFolder(data.folders[0]);
        }
      } catch (error) {
        console.error(error);
      }
    }
    fetchFolders();
  }, []);

  if (loading)
    return (
      <p style={{ textAlign: "center", padding: 40 }}>در حال بارگذاری...</p>
    );

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6">
        <div className="w-full md:w-3/4">
          <ComponentCard title="ویرایش پست">
            <div>
              <Label className="font-bold text-md">عنوان</Label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full mt-1 p-2 rounded-md border border-gray-300"
              />
            </div>
            <div>
              <Label className="font-bold text-md">آدرس صفحه</Label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                required
                className="w-full mt-1 p-2 rounded-md border border-gray-300"
                placeholder="آدرس صفحه"
              />
            </div>
            <div>
              <Label className="font-bold text-md"> کنونیکال آدرس</Label>
              <input
                type="text"
                value={canonical}
                onChange={(e) => setCanonical(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300"
                placeholder=" کنونیکال آدرس"
              />
            </div>
            <div>
              <Label className="font-bold text-md">عنوان سئو</Label>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300"
                placeholder="عنوان سئو"
              />
            </div>

            <div>
              <Label className="font-bold text-md">توضیحات</Label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300"
                placeholder="توضیحات پست"
              />
            </div>
            <div>
              <Label className="font-bold text-md">توضیحات سئو</Label>
              <textarea
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300"
                placeholder="توضیحات متا"
              />
            </div>
            {/* switches */}
            <Label className="p-10 mt-10 bg-gray-50 rounded-2xl">
              <div className="flex flex-row gap-6 w-full">
                {[
                  { label: "اسلایدر", checked: isSlider, setter: setIsSlider },
                  { label: "ویژه", checked: isFeature, setter: setIsFeature },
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
                    <span className="text-gray-700 font-medium">{label}</span>
                  </label>
                ))}
              </div>
            </Label>
            <div>
              <Label>محتوا</Label>
              <TiptapEditor value={content} onChange={setContent} />
            </div>
            <div className="relative">
              <Label className="font-bold text-md">تگ‌ها</Label>
              <button
                type="button"
                onClick={() => {
                  if (!tags.some((tag) => tag.name === recommendedTag)) {
                    setTags([...tags, { name: recommendedTag }]);
                  }
                }}
                className={`flex items-center px-2 py-2 rounded-xl text-sm font-semibold transition-colors duration-300 ${
                  tags.some((tag) => tag.name === recommendedTag)
                    ? "bg-blue-900 text-white"
                    : "bg-blue-200 text-gray-700"
                }`}
              >
                <span
                  className={`inline-block transition-all duration-300 transform ${
                    tags.some((tag) => tag.name === recommendedTag)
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
                className="w-full p-2 mt-2 border-none rounded-md bg-gray-200 focus:outline-none focus:ring focus:ring-blue-200"
              />
              {suggestions.length > 0 && (
                <ul className="absolute z-10 w-full mt-1 bg-white border rounded-md max-h-40 overflow-y-auto shadow-lg">
                  {suggestions.map((s) => (
                    <li
                      key={s.id}
                      className="p-2 cursor-pointer hover:bg-gray-100"
                      onClick={() => {
                        if (!tags.some((tag) => tag.name === s.name)) {
                          setTags([...tags, s]);
                        }
                        setTagInput("");
                        setSuggestions([]);
                      }}
                    >
                      {s.name}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {tags.map((tag, index) => (
                <span
                  key={index}
                  className="bg-blue-200 text-black px-2 py-2 rounded-xl text-sm font-semibold flex items-center gap-2"
                >
                  {tag.name}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(index)}
                    className="text-red-500 hover:text-red-700"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </ComponentCard>
        </div>

        <div className="w-full md:w-1/4">
          {/* ===== Media Section (Same as Add Page) ===== */}
          <div className="bg-white p-4 rounded-xl border mb-6">
            <h3 className="text-lg font-semibold mb-2">تصویر و ویدیوی شاخص</h3>

            {/* Display current selections */}
            <div className="space-y-4">
              {/* Main Image */}
              {imageUrl && (
                <div className="relative group bg-white rounded-xl border-2 border-gray-100 p-3 transition-all duration-200">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center">
                      <svg
                        className="w-5 h-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
                        <g
                          id="SVGRepo_tracerCarrier"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        ></g>
                        <g id="SVGRepo_iconCarrier">
                          <circle
                            cx="16"
                            cy="8"
                            r="2"
                            stroke="#1C274C"
                            strokeWidth="1.5"
                          ></circle>
                          <path
                            d="M5 13.307L5.81051 12.5542C6.73658 11.6941 8.18321 11.7424 9.04988 12.6623L11.6974 15.4727C12.2356 16.0439 13.1166 16.1209 13.7457 15.6516C14.6522 14.9753 15.9144 15.0522 16.7322 15.8334L19 18"
                            stroke="#1C274C"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          ></path>
                          <path
                            d="M22 12C22 16.714 22 19.0711 20.5355 20.5355C19.0711 22 16.714 22 12 22C7.28595 22 4.92893 22 3.46447 20.5355C2 19.0711 2 16.714 2 12C2 7.28595 2 4.92893 3.46447 3.46447C4.92893 2 7.28595 2 12 2C16.714 2 19.0711 2 20.5355 3.46447C21.5093 4.43821 21.8356 5.80655 21.9449 8"
                            stroke="#1C274C"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          ></path>
                        </g>
                      </svg>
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
                      <svg
                        className="w-4 h-5"
                        viewBox="0 0 24 24"
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="#000000"
                      >
                        <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
                        <g
                          id="SVGRepo_tracerCarrier"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        ></g>
                        <g id="SVGRepo_iconCarrier">
                          <title>delete_2_line</title>
                          <g
                            id="页面-1"
                            stroke="none"
                            strokeWidth="1"
                            fill="none"
                            fillRule="evenodd"
                          >
                            <g
                              id="System"
                              transform="translate(-576.000000, -192.000000)"
                              fillRule="nonzero"
                            >
                              <g
                                id="delete_2_line"
                                transform="translate(576.000000, 192.000000)"
                              >
                                <path
                                  d="M24,0 L24,24 L0,24 L0,0 L24,0 Z M12.5934901,23.257841 L12.5819402,23.2595131 L12.5108777,23.2950439 L12.4918791,23.2987469 L12.4918791,23.2987469 L12.4767152,23.2950439 L12.4056548,23.2595131 C12.3958229,23.2563662 12.3870493,23.2590235 12.3821421,23.2649074 L12.3780323,23.275831 L12.360941,23.7031097 L12.3658947,23.7234994 L12.3769048,23.7357139 L12.4804777,23.8096931 L12.4953491,23.8136134 L12.4953491,23.8136134 L12.5071152,23.8096931 L12.6106902,23.7357139 L12.6232938,23.7196733 L12.6232938,23.7196733 L12.6266527,23.7031097 L12.609561,23.275831 C12.6075724,23.2657013 12.6010112,23.2592993 12.5934901,23.257841 L12.5934901,23.257841 Z M12.8583906,23.1452862 L12.8445485,23.1473072 L12.6598443,23.2396597 L12.6498822,23.2499052 L12.6498822,23.2499052 L12.6471943,23.2611114 L12.6650943,23.6906389 L12.6699349,23.7034178 L12.6699349,23.7034178 L12.678386,23.7104931 L12.8793402,23.8032389 C12.8914285,23.8068999 12.9022333,23.8029875 12.9078286,23.7952264 L12.9118235,23.7811639 L12.8776777,23.1665331 C12.8752882,23.1545897 12.8674102,23.1470016 12.8583906,23.1452862 L12.8583906,23.1452862 Z M12.1430473,23.1473072 C12.1332178,23.1423925 12.1221763,23.1452606 12.1156365,23.1525954 L12.1099173,23.1665331 L12.0757714,23.7811639 C12.0751323,23.7926639 12.0828099,23.8018602 12.0926481,23.8045676 L12.108256,23.8032389 L12.3092106,23.7104931 L12.3186497,23.7024347 L12.3186497,23.7024347 L12.3225043,23.6906389 L12.340401,23.2611114 L12.337245,23.2485176 L12.337245,23.2485176 L12.3277531,23.2396597 L12.1430473,23.1473072 Z"
                                  id="MingCute"
                                  fillRule="nonzero"
                                ></path>
                                <path
                                  d="M14.2792,2 C15.1401,2 15.9044,2.55086 16.1766,3.36754 L16.7208,5 L20,5 C20.5523,5 21,5.44772 21,6 C21,6.55227 20.5523,6.99998 20,7 L19.9975,7.07125 L19.9975,7.07125 L19.1301,19.2137 C19.018,20.7837 17.7117,22 16.1378,22 L7.86224,22 C6.28832,22 4.982,20.7837 4.86986,19.2137 L4.00254,7.07125 C4.00083,7.04735 3.99998,7.02359 3.99996,7 C3.44769,6.99998 3,6.55227 3,6 C3,5.44772 3.44772,5 4,5 L7.27924,5 L7.82339,3.36754 C8.09562,2.55086 8.8599,2 9.72076,2 L14.2792,2 Z M17.9975,7 L6.00255,7 L6.86478,19.0712 C6.90216,19.5946 7.3376,20 7.86224,20 L16.1378,20 C16.6624,20 17.0978,19.5946 17.1352,19.0712 L17.9975,7 Z M10,10 C10.51285,10 10.9355092,10.386027 10.9932725,10.8833761 L11,11 L11,16 C11,16.5523 10.5523,17 10,17 C9.48715929,17 9.06449214,16.613973 9.00672766,16.1166239 L9,16 L9,11 C9,10.4477 9.44771,10 10,10 Z M14,10 C14.5523,10 15,10.4477 15,11 L15,16 C15,16.5523 14.5523,17 14,17 C13.4477,17 13,16.5523 13,16 L13,11 C13,10.4477 13.4477,10 14,10 Z M14.2792,4 L9.72076,4 L9.38743,5 L14.6126,5 L14.2792,4 Z"
                                  id="形状"
                                  fill="#5e5e5e"
                                ></path>
                              </g>
                            </g>
                          </g>
                        </g>
                      </svg>
                    </button>
                  </div>
                </div>
              )}

              {/* Video */}
              {/* Video */}
              {videoUrl && (
                <div className="relative group bg-white rounded-xl border-2 border-gray-100 p-3">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center">
                      <svg
                        className="w-5 h-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
                        <g
                          id="SVGRepo_tracerCarrier"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        ></g>
                        <g id="SVGRepo_iconCarrier">
                          <path
                            d="M2.94414 8.28418C3.31747 6.62497 4.60448 5.31882 6.26653 4.91238C8.53218 4.35834 10.9252 4.36467 13.1909 4.91871C14.832 5.32005 16.1361 6.59343 16.549 8.22135L16.574 8.31991C17.1868 10.7356 17.1868 13.2644 16.574 15.6801L16.549 15.7787C16.1361 17.4066 14.832 18.68 13.1909 19.0813C10.9252 19.6353 8.53218 19.6417 6.26653 19.0876C4.60449 18.6812 3.31747 17.375 2.94414 15.7158L2.8825 15.4419C2.3725 13.1752 2.3725 10.8248 2.8825 8.55815L2.94414 8.28418Z"
                            stroke="#363853"
                            strokeWidth="1.5"
                          ></path>
                          <path
                            d="M16.6633 15.3084L16.8603 15.3736C16.9115 15.3905 16.9614 15.4111 17.0097 15.4351L18.6936 16.2713C19.9829 16.9117 21.5 15.9804 21.5 14.5485L21.5 9.81013C21.5 8.29729 19.8246 7.37498 18.533 8.17679L17.0474 9.09908C16.9742 9.14452 16.9064 9.19808 16.8453 9.25871L16.7904 9.31325C17.1526 11.2977 17.1102 13.3366 16.6633 15.3084Z"
                            stroke="#363853"
                            strokeWidth="1.5"
                          ></path>
                        </g>
                      </svg>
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
                      <svg
                        className="w-4 h-5"
                        viewBox="0 0 24 24"
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="#000000"
                      >
                        <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
                        <g
                          id="SVGRepo_tracerCarrier"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        ></g>
                        <g id="SVGRepo_iconCarrier">
                          <title>delete_2_line</title>
                          <g
                            id="页面-1"
                            stroke="none"
                            strokeWidth="1"
                            fill="none"
                            fillRule="evenodd"
                          >
                            <g
                              id="System"
                              transform="translate(-576.000000, -192.000000)"
                              fillRule="nonzero"
                            >
                              <g
                                id="delete_2_line"
                                transform="translate(576.000000, 192.000000)"
                              >
                                <path
                                  d="M24,0 L24,24 L0,24 L0,0 L24,0 Z M12.5934901,23.257841 L12.5819402,23.2595131 L12.5108777,23.2950439 L12.4918791,23.2987469 L12.4918791,23.2987469 L12.4767152,23.2950439 L12.4056548,23.2595131 C12.3958229,23.2563662 12.3870493,23.2590235 12.3821421,23.2649074 L12.3780323,23.275831 L12.360941,23.7031097 L12.3658947,23.7234994 L12.3769048,23.7357139 L12.4804777,23.8096931 L12.4953491,23.8136134 L12.4953491,23.8136134 L12.5071152,23.8096931 L12.6106902,23.7357139 L12.6232938,23.7196733 L12.6232938,23.7196733 L12.6266527,23.7031097 L12.609561,23.275831 C12.6075724,23.2657013 12.6010112,23.2592993 12.5934901,23.257841 L12.5934901,23.257841 Z M12.8583906,23.1452862 L12.8445485,23.1473072 L12.6598443,23.2396597 L12.6498822,23.2499052 L12.6498822,23.2499052 L12.6471943,23.2611114 L12.6650943,23.6906389 L12.6699349,23.7034178 L12.6699349,23.7034178 L12.678386,23.7104931 L12.8793402,23.8032389 C12.8914285,23.8068999 12.9022333,23.8029875 12.9078286,23.7952264 L12.9118235,23.7811639 L12.8776777,23.1665331 C12.8752882,23.1545897 12.8674102,23.1470016 12.8583906,23.1452862 L12.8583906,23.1452862 Z M12.1430473,23.1473072 C12.1332178,23.1423925 12.1221763,23.1452606 12.1156365,23.1525954 L12.1099173,23.1665331 L12.0757714,23.7811639 C12.0751323,23.7926639 12.0828099,23.8018602 12.0926481,23.8045676 L12.108256,23.8032389 L12.3092106,23.7104931 L12.3186497,23.7024347 L12.3186497,23.7024347 L12.3225043,23.6906389 L12.340401,23.2611114 L12.337245,23.2485176 L12.337245,23.2485176 L12.3277531,23.2396597 L12.1430473,23.1473072 Z"
                                  id="MingCute"
                                  fillRule="nonzero"
                                ></path>
                                <path
                                  d="M14.2792,2 C15.1401,2 15.9044,2.55086 16.1766,3.36754 L16.7208,5 L20,5 C20.5523,5 21,5.44772 21,6 C21,6.55227 20.5523,6.99998 20,7 L19.9975,7.07125 L19.9975,7.07125 L19.1301,19.2137 C19.018,20.7837 17.7117,22 16.1378,22 L7.86224,22 C6.28832,22 4.982,20.7837 4.86986,19.2137 L4.00254,7.07125 C4.00083,7.04735 3.99998,7.02359 3.99996,7 C3.44769,6.99998 3,6.55227 3,6 C3,5.44772 3.44772,5 4,5 L7.27924,5 L7.82339,3.36754 C8.09562,2.55086 8.8599,2 9.72076,2 L14.2792,2 Z M17.9975,7 L6.00255,7 L6.86478,19.0712 C6.90216,19.5946 7.3376,20 7.86224,20 L16.1378,20 C16.6624,20 17.0978,19.5946 17.1352,19.0712 L17.9975,7 Z M10,10 C10.51285,10 10.9355092,10.386027 10.9932725,10.8833761 L11,11 L11,16 C11,16.5523 10.5523,17 10,17 C9.48715929,17 9.06449214,16.613973 9.00672766,16.1166239 L9,16 L9,11 C9,10.4477 9.44771,10 10,10 Z M14,10 C14.5523,10 15,10.4477 15,11 L15,16 C15,16.5523 14.5523,17 14,17 C13.4477,17 13,16.5523 13,16 L13,11 C13,10.4477 13.4477,10 14,10 Z M14.2792,4 L9.72076,4 L9.38743,5 L14.6126,5 L14.2792,4 Z"
                                  id="形状"
                                  fill="#5e5e5e"
                                ></path>
                              </g>
                            </g>
                          </g>
                        </g>
                      </svg>
                    </button>
                  </div>
                </div>
              )}
              {/* Empty State */}
              {!imageUrl && !videoUrl && (
                <div className="text-center py-6 px-4 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50 mb-4">
                  <svg
                    className="w-8 h-8 text-gray-400 mx-auto mb-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  <p className="text-gray-500 text-sm">
                    رسانه شاخصی وجود ندارد
                  </p>
                </div>
              )}
            </div>

            {/* Media selection buttons */}
            <div className="space-y-2 mt-3">
              <button
                type="button"
                onClick={() => openMediaModal("image")}
                className="w-full bg-blue-50 text-gray-700 px-3 py-2 rounded text-sm"
              >
                انتخاب تصویر شاخص
              </button>

              <button
                type="button"
                onClick={() => openMediaModal("video")}
                className="w-full bg-purple-50 text-gray-700 px-3 py-2 rounded text-sm"
              >
                انتخاب ویدیوی شاخص
              </button>
            </div>

            {/* Image Alt Input */}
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
              value={categoryId}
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
                <label key={cat.id} className="inline-flex items-center gap-2">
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

          {/* Indexing Checkbox */}
          <label className="flex items-center gap-2 mt-4 cursor-pointer">
            <input
              type="checkbox"
              checked={isIndexed}
              onChange={(e) => setIsIndexed(e.target.checked)}
              className="h-4 w-4"
            />
            <span>اجازه ایندکس توسط موتورهای جستجو</span>
          </label>

          {/* Post status (draft/published) select */}
          <div className="mt-6 border border-gray-200 p-5 rounded-2xl ">
            <label className="block mb-2 font-semibold">زمان انتشار</label>

            {!allowScheduling ? (
              <div className="bg-gray-100 p-3 rounded-md text-gray-700">
                این پست قبلاً منتشر شده است و نمی‌توان زمان انتشار آن را تغییر
                داد.
              </div>
            ) : (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowCalendar(!showCalendar)}
                    className="w-full p-2 border border-gray-300 rounded-md text-right"
                    disabled={!allowScheduling}
                  >
                    {publishDate
                      ? new Date(publishDate).toLocaleString("fa-IR")
                      : "انتخاب تاریخ انتشار"}
                  </button>
                  {showCalendar && allowScheduling && (
                    <div className="absolute top-20 z-10 mt-1 rounded-b-md">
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
            )}
          </div>

          <div className="flex flex-col gap-4 mt-10 border border-gray-200 rounded-2xl p-5 shadow">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="radio"
                  name="postStatus"
                  checked={postStatus === "draft"}
                  onChange={() => {
                    setPostStatus("draft");
                    setPublishDate(null);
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
                    setPublishDate(null);
                    setAllowScheduling(true);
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
            {showMessage && (
              <MessageModal
                isOpen={showMessage}
                message={status || ""}
                onClose={() => {
                  setShowMessage(false);
                  setStatus(null);
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* ===== Media Modal ===== */}
      {isMediaModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4">
          <div className="bg-white p-4 rounded-2xl shadow-xl w-full max-w-6xl h-[90vh] overflow-hidden relative flex flex-col">
            <div className="flex-shrink-0 flex justify-between items-center p-2 border-b">
              <h3 className="text-lg font-semibold">
                {modalMode === "image"
                  ? "انتخاب تصویر شاخص"
                  : "انتخاب ویدیوی شاخص"}
              </h3>
              <button
                onClick={() => setIsMediaModalOpen(false)}
                className="text-red-600 hover:bg-red-100 p-2 rounded-full"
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
    </AdminLayout>
  );
}
