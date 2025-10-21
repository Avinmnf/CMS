import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import AdminLayout from "@/layout/AdminLayout";
import TiptapEditor from "@/components/form/editor";
import Label from "@/components/form/Label";
import ImageSelector from "@/components/uppy/imageselector";
import { Calendar } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import TimePicker from "react-multi-date-picker/plugins/time_picker";
import Image from "next/image";
import Input from "@/components/form/input/InputField";

type DiscountInput = {
  id?: string;
  title?: string;
  percentage: number;
  startDate: string;
  endDate: string;
  active?: boolean;
};

type Variant = {
  id?: string;
  attributeValueIds: string[];
  price: number;
  stock: number;
  discounts?: DiscountInput[];
};

type Category = {
  id: string;
  title: string;
  attributes: {
    id: string;
    name: string;
    values: { id: string; value: string }[];
  }[];
};
export type ProductInputFieldInput = {
  id?: string;
  label: string;
  placeholder?: string;
  fieldType: "text" | "textarea" | "number" | "url" | "select";
  required: "required" | "optional";
};
export default function EditProductPage() {
  const router = useRouter();
  const { id: productId } = router.query;
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [status, setStatus] = useState<"draft" | "published" | "scheduled">(
    "draft"
  );

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [selectedAttrValues, setSelectedAttrValues] = useState<
    Record<string, Set<string>>
  >({});
  const [variants, setVariants] = useState<Variant[]>([]);
  const [productDiscounts, setProductDiscounts] = useState<DiscountInput[]>([]);

  // states for image modal
  const [isGalleryModalOpen, setIsGalleryModalOpen] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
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
  const [selectingGallery, setSelectingGallery] = useState(false);
  type SelectedImage = { id: string; url: string };
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialVariants, setInitialVariants] = useState<Variant[]>([]);

  // calender
  const [publishDate, setPublishDate] = useState<Date | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [tempDate, setTempDate] = useState<Date | null>(null);

  const selectedCategory = categories.find(
    (cat) => cat.id === selectedCategoryId
  );

  // input fields
  const [inputFields, setInputFields] = useState<ProductInputFieldInput[]>([]);

  useEffect(() => {
    fetch("/api/product-test/categories")
      .then((res) => res.json())
      .then((data) => setCategories(data.categories ?? []));
  }, []);

  useEffect(() => {
    fetch("/api/folders")
      .then((res) => res.json())
      .then((data) => {
        setFolders(data.folders ?? []);
        setSelectedFolder(data.folders?.[0] ?? "");
      });
  }, []);
  const normalizedFields = inputFields.map((f) => ({
    ...f,
    required: f.required === "optional" ? "optional" : "required",
    fieldType: f.fieldType || "text",
    label: f.label || "Field",
  }));

  useEffect(() => {
    if (!productId) return;

    async function fetchProduct() {
      const res = await fetch("/api/product-test/products");
      const json = await res.json();
      const product = json.products.find((p: any) => p.id === productId);

      if (!product) {
        setMessage("❌ محصول پیدا نشد");
        return;
      }

      setTitle(product.title);
      setSlug(product.slug);
      setDescription(product.description || "");
      setContent(product.content || "");
      setSeoTitle(product.seoTitle || "");
      setSeoDescription(product.seoDescription || "");
      setStatus(product.status || "draft");
      setImageUrl(product.imageUrl || "");
      setVideoUrl(product.videoUrl || "");
      setGalleryUrls(product.galleryUrls || []);
      setSelectedCategoryId(product.category?.id || "");
      setProductDiscounts(product.discounts || []);
      setInputFields(
        (product.inputFields ?? []).map((f: any) => ({
          id: f.id,
          label: f.label || "", // ← make sure label is defined
          placeholder: f.placeholder || "",
          fieldType: f.fieldType || "text",
          required: f.required === "optional" ? "optional" : "required",
        }))
      );

      console.log(product.inputFields);
      const attrMap: Record<string, Set<string>> = {};
      product.variants?.forEach((variant: any) => {
        variant.attributeValues.forEach((av: any) => {
          if (!attrMap[av.attribute.id]) attrMap[av.attribute.id] = new Set();
          attrMap[av.attribute.id].add(av.id);
        });
      });
      setSelectedAttrValues(attrMap);

      const restoredVariants = product.variants.map((variant: any) => ({
        id: variant.id,
        attributeValueIds: variant.attributeValues.map((av: any) => av.id),
        price: variant.price,
        stock: variant.stock,
        discounts: variant.discounts || [],
      }));
      setVariants(restoredVariants);
      setInitialVariants(restoredVariants); // ← مهم برای جلوگیری از دو برابر شدن
    }

    fetchProduct();
  }, [productId]);

  useEffect(() => {
    if (!selectedCategoryId) return setVariants([]);

    const attrValuesArrays = Object.values(selectedAttrValues).map((set) =>
      Array.from(set)
    );
    const activeValues = attrValuesArrays.filter((arr) => arr.length > 0);

    if (activeValues.length === 0) {
      setVariants([]);
      return;
    }

    const combos = cartesian(activeValues);

    // استفاده از initialVariants برای جلوگیری از دو برابر شدن
    const variantMap = new Map<string, Variant>();
    initialVariants.forEach((v) => {
      const key = [...v.attributeValueIds].sort().join(",");
      variantMap.set(key, v);
    });

    const newVariants: Variant[] = combos.map((combo) => {
      const key = [...combo].sort().join(",");
      const existing = variantMap.get(key);
      return {
        attributeValueIds: combo,
        price: existing?.price ?? 0,
        stock: existing?.stock ?? 0,
        discounts: existing?.discounts ? [...existing.discounts] : [],
        id: existing?.id,
      };
    });

    setVariants(newVariants);
  }, [selectedAttrValues, selectedCategoryId, initialVariants]);

  function cartesian(arrays: string[][]): string[][] {
    return arrays.reduce((a, b) => a.flatMap((d) => b.map((e) => [...d, e])), [
      [],
    ] as string[][]);
  }

  function toggleAttrValue(attrId: string, valId: string) {
    setSelectedAttrValues((prev) => {
      const prevSet = prev[attrId] ?? new Set();
      const newSet = new Set(prevSet);
      if (newSet.has(valId)) newSet.delete(valId);
      else newSet.add(valId);
      return { ...prev, [attrId]: newSet };
    });
  }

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

  function updateVariantField(
    index: number,
    field: "price" | "stock",
    value: string
  ) {
    setVariants((prev) => {
      const updated = [...prev];
      const updatedVariant = { ...updated[index] };
      updatedVariant[field] = value === "" ? 0 : Number(value);
      updated[index] = updatedVariant;
      return updated;
    });
  }

  function handleConfirm(selected: SelectedImage[]) {
    if (selectingGallery) {
      const uniqueUrls = Array.from(new Set(selected.map((img) => img.url)));
      setGalleryUrls(uniqueUrls);
    } else {
      if (selected.length > 0) setImageUrl(selected[0].url);
    }
    setIsModalOpen(false);
  }

  // new functions for gallery
  const openMediaModal = (mode: "image" | "video" | "gallery") => {
    setModalMode(mode);
    setSelectedImages([]); // Reset selection when opening modal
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
        // Only use images for main image
        const image = selected.find((item) => item.type === "image");
        if (image) {
          setImageUrl(image.url);
        }
        break;
      case "video":
        // Only use videos for main video
        const video = selected.find((item) => item.type === "video");
        if (video) {
          setVideoUrl(video.url);
        }
        break;
      case "gallery":
        // Use all selected items for gallery
        const urls = selected.map((item) => item.url);
        setGalleryUrls(urls);
        break;
    }

    setIsMediaModalOpen(false);
  };

  // FIXED: Remove from gallery function
  const removeFromGallery = (url: string) => {
    setGalleryUrls((prev) => prev.filter((gUrl) => gUrl !== url));
    // Don't remove from imageUrl/videoUrl automatically - let user decide
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/product-test/products", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: {
            id: productId,
            title,
            slug,
            description,
            content,
            seoTitle,
            seoDescription,
            status,
            selectedCategoryId,
            imageUrl,
            videoUrl,
            galleryUrls,
            variants: variants.map((v) => ({
              id: v.id,
              attributeValueIds: v.attributeValueIds,
              price: v.price,
              stock: v.stock,
              discounts: v.discounts || [],
            })),
            discounts: productDiscounts,
            inputFields: normalizedFields,
          },
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage("خطا: " + (result.error || "نا مشخص"));
      } else {
        setMessage("✅ محصول با موفقیت به‌ روز رسانی شد!");
        setTimeout(() => router.push("/products"), 1500);
      }
    } catch (error) {
      setMessage("❌ خطا در ارتباط با سرور");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Discount functions
  const addProductDiscount = () => {
    setProductDiscounts((prev) => [
      ...prev,
      {
        title: "",
        percentage: 10,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        active: true,
      },
    ]);
  };

  const updateProductDiscount = (
    index: number,
    field: keyof DiscountInput,
    value: any
  ) => {
    setProductDiscounts((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const removeProductDiscount = (index: number) => {
    setProductDiscounts((prev) => prev.filter((_, i) => i !== index));
  };

  const addVariantDiscount = (variantIndex: number) => {
    setVariants((prev) => {
      const updated = [...prev];
      const variant = { ...updated[variantIndex] };
      variant.discounts = [
        ...(variant.discounts || []),
        {
          title: "",
          percentage: 10,
          startDate: new Date().toISOString(),
          endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          active: true,
        },
      ];
      updated[variantIndex] = variant;
      return updated;
    });
  };

  const updateVariantDiscount = (
    variantIndex: number,
    discountIndex: number,
    field: keyof DiscountInput,
    value: any
  ) => {
    setVariants((prev) => {
      const updated = [...prev];
      const variant = { ...updated[variantIndex] };
      const discounts = [...(variant.discounts || [])];
      discounts[discountIndex] = {
        ...discounts[discountIndex],
        [field]: value,
      };
      variant.discounts = discounts;
      updated[variantIndex] = variant;
      return updated;
    });
  };

  const removeVariantDiscount = (
    variantIndex: number,
    discountIndex: number
  ) => {
    setVariants((prev) => {
      const updated = [...prev];
      const variant = { ...updated[variantIndex] };
      variant.discounts = (variant.discounts || []).filter(
        (_, i) => i !== discountIndex
      );
      updated[variantIndex] = variant;
      return updated;
    });
  };

  return (
    <AdminLayout>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col lg:flex-row gap-6 p-6"
      >
        <div className="w-full lg:w-2/3 bg-white p-6 rounded-xl border space-y-6">
          <h2 className="text-2xl font-bold">ویرایش محصول</h2>

          <Label>عنوان</Label>
          <input
            className="w-full border p-2 rounded"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <Label>آدرس صفحه</Label>
          <input
            className="w-full border p-2 rounded"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
          />

          <Label>عنوان سئو</Label>
          <input
            className="w-full border p-2 rounded"
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
          />

          <Label>توضیحات کوتاه</Label>
          <textarea
            className="w-full border p-2 rounded"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <Label>توضیحات سئو</Label>
          <textarea
            className="w-full border p-2 rounded"
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
          />

          <Label>دسته‌بندی</Label>

          <select
            className="border border-gray-300 rounded-md px-3 py-2 w-full max-w-xs focus:outline-none focus:ring-1 ring-blue-300"
            value={selectedCategoryId}
            onChange={(e) => setSelectedCategoryId(e.target.value)}
          >
            <option value="">-- انتخاب --</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.title}
              </option>
            ))}
          </select>

          {selectedCategory && selectedCategory.attributes.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xl font-semibold mb-4">ویژگی‌ ها</h2>
              {selectedCategory.attributes.map((attr) => (
                <div key={attr.id} className="mb-4">
                  <p className="font-medium mb-2">{attr.name}</p>
                  {attr.values.map((val) => (
                    <label
                      key={val.id}
                      className="mr-4 inline-flex items-center"
                    >
                      <input
                        type="checkbox"
                        checked={
                          selectedAttrValues[attr.id]?.has(val.id) || false
                        }
                        onChange={() => toggleAttrValue(attr.id, val.id)}
                        className="form-checkbox h-5 w-5 text-indigo-600"
                      />
                      <span className="mr-2">{val.value}</span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          )}

          {variants.length > 0 && (
            <div className="mt-8 overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-300 px-4 py-2 text-center">
                      شناسه
                    </th>
                    <th className="border border-gray-300 px-4 py-2 text-center">
                      قیمت
                    </th>
                    <th className="border border-gray-300 px-4 py-2 text-center">
                      موجودی
                    </th>
                    <th className="border border-gray-300 px-4 py-2 text-center">
                      تخفیف‌ ها
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {variants.map((v, i) => {
                    const labels = v.attributeValueIds.map((valId) => {
                      for (const attr of selectedCategory?.attributes || []) {
                        const val = attr.values.find((v) => v.id === valId);
                        if (val) return `${attr.name}: ${val.value}`;
                      }
                      return "";
                    });
                    return (
                      <tr key={i} className="even:bg-gray-50">
                        <td className="border border-gray-300 px-4 py-2">
                          {labels.join(", ")}
                        </td>
                        <td className="border border-gray-300 px-4 py-2">
                          <input
                            type="number"
                            value={v.price}
                            onChange={(e) =>
                              updateVariantField(i, "price", e.target.value)
                            }
                            className="w-full border border-gray-300 rounded-md px-2 py-1 focus:outline-none"
                          />
                        </td>
                        <td className="border border-gray-300 px-4 py-2">
                          <input
                            type="number"
                            value={v.stock}
                            onChange={(e) =>
                              updateVariantField(i, "stock", e.target.value)
                            }
                            className="w-full border border-gray-300 rounded-md px-2 py-1 focus:outline-none"
                          />
                        </td>
                        <td className="border border-gray-300 px-4 py-2">
                          <button
                            type="button"
                            onClick={() => addVariantDiscount(i)}
                            className="text-blue-600 text-sm"
                          >
                            + افزودن تخفیف
                          </button>
                          {v.discounts?.map((discount, dIndex) => (
                            <div
                              key={dIndex}
                              className="mt-2 p-2 border rounded bg-gray-50"
                            >
                              <div className="flex justify-between">
                                <input
                                  type="text"
                                  placeholder="عنوان تخفیف"
                                  value={discount.title}
                                  onChange={(e) =>
                                    updateVariantDiscount(
                                      i,
                                      dIndex,
                                      "title",
                                      e.target.value
                                    )
                                  }
                                  className="border p-1 rounded text-sm w-1/3"
                                />
                                <input
                                  type="number"
                                  value={discount.percentage}
                                  onChange={(e) =>
                                    updateVariantDiscount(
                                      i,
                                      dIndex,
                                      "percentage",
                                      Number(e.target.value)
                                    )
                                  }
                                  className="border p-1 rounded text-sm w-1/4"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeVariantDiscount(i, dIndex)
                                  }
                                  className="text-red-500 text-sm"
                                >
                                  حذف
                                </button>
                              </div>
                              <div className="flex mt-2 gap-2 text-sm">
                                <input
                                  type="date"
                                  value={discount.startDate.split("T")[0]}
                                  onChange={(e) =>
                                    updateVariantDiscount(
                                      i,
                                      dIndex,
                                      "startDate",
                                      new Date(e.target.value).toISOString()
                                    )
                                  }
                                  className="border p-1 rounded"
                                />
                                <input
                                  type="date"
                                  value={discount.endDate.split("T")[0]}
                                  onChange={(e) =>
                                    updateVariantDiscount(
                                      i,
                                      dIndex,
                                      "endDate",
                                      new Date(e.target.value).toISOString()
                                    )
                                  }
                                  className="border p-1 rounded"
                                />
                              </div>
                            </div>
                          ))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-8 border-t pt-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">تخفیف‌ های محصول</h3>
              <button
                type="button"
                onClick={addProductDiscount}
                className="bg-blue-100 text-blue-800 px-3 py-1 rounded text-sm"
              >
                + افزودن تخفیف محصول
              </button>
            </div>
            {productDiscounts.map((discount, index) => (
              <div key={index} className="mb-4 p-3 border rounded bg-gray-50">
                <div className="flex justify-between items-start">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        عنوان
                      </label>
                      <input
                        type="text"
                        value={discount.title}
                        onChange={(e) =>
                          updateProductDiscount(index, "title", e.target.value)
                        }
                        className="w-full border p-2 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        درصد تخفیف
                      </label>
                      <input
                        type="number"
                        value={discount.percentage}
                        onChange={(e) =>
                          updateProductDiscount(
                            index,
                            "percentage",
                            Number(e.target.value)
                          )
                        }
                        className="w-full border p-2 rounded"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={discount.active ?? true}
                        onChange={(e) =>
                          updateProductDiscount(
                            index,
                            "active",
                            e.target.checked
                          )
                        }
                        id={`discount-active-${index}`}
                      />
                      <label
                        htmlFor={`discount-active-${index}`}
                        className="text-sm"
                      >
                        فعال
                      </label>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeProductDiscount(index)}
                    className="text-red-500 p-2"
                  >
                    حذف
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      تاریخ شروع
                    </label>
                    <input
                      type="date"
                      value={discount.startDate.split("T")[0]}
                      onChange={(e) =>
                        updateProductDiscount(
                          index,
                          "startDate",
                          new Date(e.target.value).toISOString()
                        )
                      }
                      className="w-full border p-2 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      تاریخ پایان
                    </label>
                    <input
                      type="date"
                      value={discount.endDate.split("T")[0]}
                      onChange={(e) =>
                        updateProductDiscount(
                          index,
                          "endDate",
                          new Date(e.target.value).toISOString()
                        )
                      }
                      className="w-full border p-2 rounded"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <label className="block font-bold text-md mb-1">محتوا</label>
            <TiptapEditor value={content} onChange={setContent} />
          </div>

          <div className="text-center">
            <button
              type="submit"
              className="bg-blue-800 hover:bg-green-800 text-white px-6 py-3 rounded"
              disabled={loading}
            >
              {loading ? "در حال ذخیره…" : "ذخیره محصول"}
            </button>
          </div>

          {message && <p className="text-center text-red-600">{message}</p>}
        </div>

        <div className="w-full lg:w-1/3 space-y-6">
          {/* FIXED: Improved media gallery section */}
          <div className="bg-white p-4 rounded-xl border">
            <h3 className="text-lg font-semibold mb-2">
              گالری تصاویر و ویدیوها
            </h3>
            {/* Display current selections */}
            <div className="space-y-4">
              {/* Main Image - Simple Card */}
              {imageUrl && (
                <div className="relative group bg-white rounded-xl border-2 border-gray-100 p-3  transition-all duration-200">
                  {/* Header with Icon */}
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6  rounded-full flex items-center justify-center">
                      <svg
                        className="w-5 h-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
                        <g
                          id="SVGRepo_tracerCarrier"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        ></g>
                        <g id="SVGRepo_iconCarrier">
                          <circle
                            cx="16"
                            cy="8"
                            r="2"
                            stroke="#1C274C"
                            stroke-width="1.5"
                          ></circle>
                          <path
                            d="M5 13.307L5.81051 12.5542C6.73658 11.6941 8.18321 11.7424 9.04988 12.6623L11.6974 15.4727C12.2356 16.0439 13.1166 16.1209 13.7457 15.6516C14.6522 14.9753 15.9144 15.0522 16.7322 15.8334L19 18"
                            stroke="#1C274C"
                            stroke-width="1.5"
                            stroke-linecap="round"
                          ></path>
                          <path
                            d="M22 12C22 16.714 22 19.0711 20.5355 20.5355C19.0711 22 16.714 22 12 22C7.28595 22 4.92893 22 3.46447 20.5355C2 19.0711 2 16.714 2 12C2 7.28595 2 4.92893 3.46447 3.46447C4.92893 2 7.28595 2 12 2C16.714 2 19.0711 2 20.5355 3.46447C21.5093 4.43821 21.8356 5.80655 21.9449 8"
                            stroke="#1C274C"
                            stroke-width="1.5"
                            stroke-linecap="round"
                          ></path>
                        </g>
                      </svg>
                    </div>
                    <span className="text-sm font-medium text-gray-700">
                      تصویر اصلی
                    </span>
                  </div>

                  {/* Image Preview */}
                  <div className="relative aspect-[5/3] bg-gray-100 rounded-lg overflow-hidden">
                    <Image
                      src={imageUrl}
                      alt="تصویر شاخص محصول"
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
                      <svg
                      className="w-4 h-5"
                        viewBox="0 0 24 24"
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="#000000"
                      >
                        <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
                        <g
                          id="SVGRepo_tracerCarrier"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        ></g>
                        <g id="SVGRepo_iconCarrier">
                          {" "}
                          <title>delete_2_line</title>{" "}
                          <g
                            id="页面-1"
                            stroke="none"
                            stroke-width="1"
                            fill="none"
                            fill-rule="evenodd"
                          >
                            {" "}
                            <g
                              id="System"
                              transform="translate(-576.000000, -192.000000)"
                              fill-rule="nonzero"
                            >
                              {" "}
                              <g
                                id="delete_2_line"
                                transform="translate(576.000000, 192.000000)"
                              >
                                {" "}
                                <path
                                  d="M24,0 L24,24 L0,24 L0,0 L24,0 Z M12.5934901,23.257841 L12.5819402,23.2595131 L12.5108777,23.2950439 L12.4918791,23.2987469 L12.4918791,23.2987469 L12.4767152,23.2950439 L12.4056548,23.2595131 C12.3958229,23.2563662 12.3870493,23.2590235 12.3821421,23.2649074 L12.3780323,23.275831 L12.360941,23.7031097 L12.3658947,23.7234994 L12.3769048,23.7357139 L12.4804777,23.8096931 L12.4953491,23.8136134 L12.4953491,23.8136134 L12.5071152,23.8096931 L12.6106902,23.7357139 L12.6232938,23.7196733 L12.6232938,23.7196733 L12.6266527,23.7031097 L12.609561,23.275831 C12.6075724,23.2657013 12.6010112,23.2592993 12.5934901,23.257841 L12.5934901,23.257841 Z M12.8583906,23.1452862 L12.8445485,23.1473072 L12.6598443,23.2396597 L12.6498822,23.2499052 L12.6498822,23.2499052 L12.6471943,23.2611114 L12.6650943,23.6906389 L12.6699349,23.7034178 L12.6699349,23.7034178 L12.678386,23.7104931 L12.8793402,23.8032389 C12.8914285,23.8068999 12.9022333,23.8029875 12.9078286,23.7952264 L12.9118235,23.7811639 L12.8776777,23.1665331 C12.8752882,23.1545897 12.8674102,23.1470016 12.8583906,23.1452862 L12.8583906,23.1452862 Z M12.1430473,23.1473072 C12.1332178,23.1423925 12.1221763,23.1452606 12.1156365,23.1525954 L12.1099173,23.1665331 L12.0757714,23.7811639 C12.0751323,23.7926639 12.0828099,23.8018602 12.0926481,23.8045676 L12.108256,23.8032389 L12.3092106,23.7104931 L12.3186497,23.7024347 L12.3186497,23.7024347 L12.3225043,23.6906389 L12.340401,23.2611114 L12.337245,23.2485176 L12.337245,23.2485176 L12.3277531,23.2396597 L12.1430473,23.1473072 Z"
                                  id="MingCute"
                                  fill-rule="nonzero"
                                >
                                  {" "}
                                </path>{" "}
                                <path
                                  d="M14.2792,2 C15.1401,2 15.9044,2.55086 16.1766,3.36754 L16.7208,5 L20,5 C20.5523,5 21,5.44772 21,6 C21,6.55227 20.5523,6.99998 20,7 L19.9975,7.07125 L19.9975,7.07125 L19.1301,19.2137 C19.018,20.7837 17.7117,22 16.1378,22 L7.86224,22 C6.28832,22 4.982,20.7837 4.86986,19.2137 L4.00254,7.07125 C4.00083,7.04735 3.99998,7.02359 3.99996,7 C3.44769,6.99998 3,6.55227 3,6 C3,5.44772 3.44772,5 4,5 L7.27924,5 L7.82339,3.36754 C8.09562,2.55086 8.8599,2 9.72076,2 L14.2792,2 Z M17.9975,7 L6.00255,7 L6.86478,19.0712 C6.90216,19.5946 7.3376,20 7.86224,20 L16.1378,20 C16.6624,20 17.0978,19.5946 17.1352,19.0712 L17.9975,7 Z M10,10 C10.51285,10 10.9355092,10.386027 10.9932725,10.8833761 L11,11 L11,16 C11,16.5523 10.5523,17 10,17 C9.48715929,17 9.06449214,16.613973 9.00672766,16.1166239 L9,16 L9,11 C9,10.4477 9.44771,10 10,10 Z M14,10 C14.5523,10 15,10.4477 15,11 L15,16 C15,16.5523 14.5523,17 14,17 C13.4477,17 13,16.5523 13,16 L13,11 C13,10.4477 13.4477,10 14,10 Z M14.2792,4 L9.72076,4 L9.38743,5 L14.6126,5 L14.2792,4 Z"
                                  id="形状"
                                  fill="#5e5e5e"
                                >
                                  {" "}
                                </path>{" "}
                              </g>{" "}
                            </g>{" "}
                          </g>{" "}
                        </g>
                      </svg>
                    </button>
                  </div>
                </div>
              )}

              {/* Video - Simple Card */}
              {videoUrl && (
                <div className="relative group bg-white rounded-xl border-2 border-gray-100 p-3 ">
                  {/* Header with Icon */}
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center">
                      <svg
                        className="w-5 h-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
                        <g
                          id="SVGRepo_tracerCarrier"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        ></g>
                        <g id="SVGRepo_iconCarrier">
                          <path
                            d="M2.94414 8.28418C3.31747 6.62497 4.60448 5.31882 6.26653 4.91238C8.53218 4.35834 10.9252 4.36467 13.1909 4.91871C14.832 5.32005 16.1361 6.59343 16.549 8.22135L16.574 8.31991C17.1868 10.7356 17.1868 13.2644 16.574 15.6801L16.549 15.7787C16.1361 17.4066 14.832 18.68 13.1909 19.0813C10.9252 19.6353 8.53218 19.6417 6.26653 19.0876C4.60449 18.6812 3.31747 17.375 2.94414 15.7158L2.8825 15.4419C2.3725 13.1752 2.3725 10.8248 2.8825 8.55815L2.94414 8.28418Z"
                            stroke="#363853"
                            stroke-width="1.5"
                          ></path>
                          <path
                            d="M16.6633 15.3084L16.8603 15.3736C16.9115 15.3905 16.9614 15.4111 17.0097 15.4351L18.6936 16.2713C19.9829 16.9117 21.5 15.9804 21.5 14.5485L21.5 9.81013C21.5 8.29729 19.8246 7.37498 18.533 8.17679L17.0474 9.09908C16.9742 9.14452 16.9064 9.19808 16.8453 9.25871L16.7904 9.31325C17.1526 11.2977 17.1102 13.3366 16.6633 15.3084Z"
                            stroke="#363853"
                            stroke-width="1.5"
                          ></path>
                        </g>
                      </svg>
                    </div>
                    <span className="text-sm font-medium text-gray-700">
                      ویدیوی اصلی
                    </span>
                  </div>

                  {/* Video Preview */}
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

                  {/* Footer with Actions */}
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
                        <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
                        <g
                          id="SVGRepo_tracerCarrier"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        ></g>
                        <g id="SVGRepo_iconCarrier">
                          {" "}
                          <title>delete_2_line</title>{" "}
                          <g
                            id="页面-1"
                            stroke="none"
                            stroke-width="1"
                            fill="none"
                            fill-rule="evenodd"
                          >
                            {" "}
                            <g
                              id="System"
                              transform="translate(-576.000000, -192.000000)"
                              fill-rule="nonzero"
                            >
                              {" "}
                              <g
                                id="delete_2_line"
                                transform="translate(576.000000, 192.000000)"
                              >
                                {" "}
                                <path
                                  d="M24,0 L24,24 L0,24 L0,0 L24,0 Z M12.5934901,23.257841 L12.5819402,23.2595131 L12.5108777,23.2950439 L12.4918791,23.2987469 L12.4918791,23.2987469 L12.4767152,23.2950439 L12.4056548,23.2595131 C12.3958229,23.2563662 12.3870493,23.2590235 12.3821421,23.2649074 L12.3780323,23.275831 L12.360941,23.7031097 L12.3658947,23.7234994 L12.3769048,23.7357139 L12.4804777,23.8096931 L12.4953491,23.8136134 L12.4953491,23.8136134 L12.5071152,23.8096931 L12.6106902,23.7357139 L12.6232938,23.7196733 L12.6232938,23.7196733 L12.6266527,23.7031097 L12.609561,23.275831 C12.6075724,23.2657013 12.6010112,23.2592993 12.5934901,23.257841 L12.5934901,23.257841 Z M12.8583906,23.1452862 L12.8445485,23.1473072 L12.6598443,23.2396597 L12.6498822,23.2499052 L12.6498822,23.2499052 L12.6471943,23.2611114 L12.6650943,23.6906389 L12.6699349,23.7034178 L12.6699349,23.7034178 L12.678386,23.7104931 L12.8793402,23.8032389 C12.8914285,23.8068999 12.9022333,23.8029875 12.9078286,23.7952264 L12.9118235,23.7811639 L12.8776777,23.1665331 C12.8752882,23.1545897 12.8674102,23.1470016 12.8583906,23.1452862 L12.8583906,23.1452862 Z M12.1430473,23.1473072 C12.1332178,23.1423925 12.1221763,23.1452606 12.1156365,23.1525954 L12.1099173,23.1665331 L12.0757714,23.7811639 C12.0751323,23.7926639 12.0828099,23.8018602 12.0926481,23.8045676 L12.108256,23.8032389 L12.3092106,23.7104931 L12.3186497,23.7024347 L12.3186497,23.7024347 L12.3225043,23.6906389 L12.340401,23.2611114 L12.337245,23.2485176 L12.337245,23.2485176 L12.3277531,23.2396597 L12.1430473,23.1473072 Z"
                                  id="MingCute"
                                  fill-rule="nonzero"
                                >
                                  {" "}
                                </path>{" "}
                                <path
                                  d="M14.2792,2 C15.1401,2 15.9044,2.55086 16.1766,3.36754 L16.7208,5 L20,5 C20.5523,5 21,5.44772 21,6 C21,6.55227 20.5523,6.99998 20,7 L19.9975,7.07125 L19.9975,7.07125 L19.1301,19.2137 C19.018,20.7837 17.7117,22 16.1378,22 L7.86224,22 C6.28832,22 4.982,20.7837 4.86986,19.2137 L4.00254,7.07125 C4.00083,7.04735 3.99998,7.02359 3.99996,7 C3.44769,6.99998 3,6.55227 3,6 C3,5.44772 3.44772,5 4,5 L7.27924,5 L7.82339,3.36754 C8.09562,2.55086 8.8599,2 9.72076,2 L14.2792,2 Z M17.9975,7 L6.00255,7 L6.86478,19.0712 C6.90216,19.5946 7.3376,20 7.86224,20 L16.1378,20 C16.6624,20 17.0978,19.5946 17.1352,19.0712 L17.9975,7 Z M10,10 C10.51285,10 10.9355092,10.386027 10.9932725,10.8833761 L11,11 L11,16 C11,16.5523 10.5523,17 10,17 C9.48715929,17 9.06449214,16.613973 9.00672766,16.1166239 L9,16 L9,11 C9,10.4477 9.44771,10 10,10 Z M14,10 C14.5523,10 15,10.4477 15,11 L15,16 C15,16.5523 14.5523,17 14,17 C13.4477,17 13,16.5523 13,16 L13,11 C13,10.4477 13.4477,10 14,10 Z M14.2792,4 L9.72076,4 L9.38743,5 L14.6126,5 L14.2792,4 Z"
                                  id="形状"
                                  fill="#5e5e5e"
                                >
                                  {" "}
                                </path>{" "}
                              </g>{" "}
                            </g>{" "}
                          </g>{" "}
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
            {/* Gallery preview */}
            <div className="overflow-y-auto max-h-[320px] grid grid-cols-3 gap-3 mt-4">
              {galleryUrls.length === 0 ? (
                <p className="text-gray-400 italic text-sm col-span-3 text-center">
                  تصویری یا ویدیویی در گالری موجود نیست.
                </p>
              ) : (
                galleryUrls.map((url) => {
                  const isSelectedImage = url === imageUrl;
                  const isSelectedVideo = url === videoUrl;
                  const isVideo =
                    url.endsWith(".mp4") ||
                    url.endsWith(".webm") ||
                    url.endsWith(".avi") ||
                    url.endsWith(".mov");

                  return (
                    <div
                      key={url}
                      className={`group relative w-full aspect-square rounded-md overflow-hidden border transition-all duration-200
                        ${
                          isSelectedImage || isSelectedVideo
                            ? "border-blue-500 scale-[1.02] shadow-md"
                            : "border-gray-200 hover:border-gray-400"
                        }
                      `}
                    >
                      {isVideo ? (
                        <video
                          src={url}
                          className="w-full h-full object-cover"
                          controls={false}
                          muted
                        />
                      ) : (
                        <Image
                          src={url}
                          width={300}
                          height={320}
                          alt="gallery"
                          className="w-full h-full object-cover"
                          draggable={false}
                        />
                      )}

                      {isSelectedImage && (
                        <span className="absolute top-1 right-1 bg-blue-500 text-white text-[10px] px-1 rounded select-none pointer-events-none">
                          تصویر شاخص
                        </span>
                      )}
                      {isSelectedVideo && (
                        <span className="absolute top-1 right-1 bg-purple-500 text-white text-[10px] px-1 rounded select-none pointer-events-none">
                          ویدیوی شاخص
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => removeFromGallery(url)}
                        className="absolute top-1 left-1 z-10 bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        title="حذف از گالری"
                      >
                        &times;
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* FIXED: Media selection buttons */}
            <div className="space-y-2 mt-3">
              <button
                type="button"
                onClick={() => openMediaModal("gallery")}
                className="w-full bg-gray-200 px-3 py-2 rounded hover:bg-gray-300 text-sm"
              >
                انتخاب تصاویر و ویدیوهای گالری
              </button>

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
                className="w-full bg-purple-50 text-gray-700 px-3 py-2 rounded  text-sm"
              >
                انتخاب ویدیوی شاخص
              </button>
            </div>
          </div>

          {/*editing fields*/}
          <div className="border p-5 rounded-xl mt-6">
            <Label className="mb-2 text-lg font-semibold text-gray-700">
              فرم محصول
            </Label>
            {inputFields.map((field, index) => (
              <div key={field.id || index} className="mb-2 rounded-2xl">
                <div className="">
                  {/* Delete button */}
                  <button
                    className="w-1/4"
                    type="button"
                    onClick={() =>
                      setInputFields((prev) =>
                        prev.filter((_, i) => i !== index)
                      )
                    }
                  >
                    <svg
                      className="w-5 h-5 ml-2 "
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <g id="SVGRepo_bgCarrier" strokeWidth={0}></g>
                      <g
                        id="SVGRepo_tracerCarrier"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      ></g>
                      <g id="SVGRepo_iconCarrier">
                        <path
                          d="M15 12H9"
                          stroke="#1C274C"
                          strokeWidth={1.5}
                          strokeLinecap="round"
                        />
                        <path
                          d="M7 3.33782C8.47087 2.48697 10.1786 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 10.1786 2.48697 8.47087 3.33782 7"
                          stroke="#1C274C"
                          strokeWidth={1.5}
                          strokeLinecap="round"
                        />
                      </g>
                    </svg>
                  </button>
                  {/* Label */}
                  <Input
                    className="w-3/4"
                    placeholder="عنوان فیلد (label)"
                    value={field.label}
                    onChange={(e) =>
                      setInputFields((prev) => {
                        const updated = [...prev];
                        updated[index] = {
                          ...updated[index],
                          label: e.target.value,
                        };
                        return updated;
                      })
                    }
                  />
                </div>
                <div className="mt-2">
                  {/* Field type */}
                  <select
                    className="w-1/2 text-lg border p-1 border-gray-200 rounded-md"
                    value={field.fieldType}
                    onChange={(e) =>
                      setInputFields((prev) => {
                        const updated = [...prev];
                        updated[index].fieldType = e.target
                          .value as ProductInputFieldInput["fieldType"];
                        return updated;
                      })
                    }
                  >
                    <option value="text">تکست</option>
                    <option value="textarea">متن</option>
                    <option value="number">شماره</option>
                    <option value="url">آدرس صفحه</option>
                    <option value="select">موردی</option>
                  </select>

                  {/* Required / Optional */}
                  <select
                    className="w-1/2 text-lg border p-1 border-gray-200 rounded-md"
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
                  >
                    <option value="required">الزامی</option>
                    <option value="optional">انتخابی</option>
                  </select>
                </div>
              </div>
            ))}

            {/* edit field */}
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() =>
                  setInputFields((prev) => [
                    ...prev,
                    {
                      label: "",
                      fieldType: "text",
                      required: "optional",
                    },
                  ])
                }
                className="mt-3 w-full mx-auto flex items-center justify-center max-w-xs bg-[#3566AB] text-white px-3 py-2 rounded"
              >
                <svg
                  className="w-5 h-5 ml-2"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <g id="SVGRepo_bgCarrier" strokeWidth={0}></g>
                  <g
                    id="SVGRepo_tracerCarrier"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  ></g>
                  <g id="SVGRepo_iconCarrier">
                    <path
                      d="M15 12L12 12M12 12L9 12M12 12L12 9M12 12L12 15"
                      stroke="#ffffff"
                      strokeWidth={1.5}
                      strokeLinecap="round"
                    />
                    <path
                      d="M7 3.33782C8.47087 2.48697 10.1786 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 10.1786 2.48697 8.47087 3.33782 7"
                      stroke="#ffffff"
                      strokeWidth={1.5}
                      strokeLinecap="round"
                    />
                  </g>
                </svg>
                <span>افزودن فیلد جدید</span>
              </button>
            </div>
          </div>

          {/* زمان انتشار */}
          <div className="bg-white p-4 rounded-xl border space-y-3">
            <label className="block font-semibold">زمان انتشار</label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowCalendar(!showCalendar)}
                className="w-full p-2 border rounded text-right"
              >
                {publishDate
                  ? new Date(publishDate).toLocaleString("fa-IR")
                  : "انتخاب تاریخ انتشار"}
              </button>

              {showCalendar && (
                <div className="absolute z-20 bg-white border mt-1 rounded shadow">
                  <Calendar
                    value={tempDate}
                    onChange={(date: any) =>
                      setTempDate(date ? date.toDate() : null)
                    }
                    calendar={persian}
                    locale={persian_fa}
                    plugins={[<TimePicker position="bottom" />]}
                    minDate={new Date()}
                  />
                  <div className="flex divide-x border-t">
                    <button
                      type="button"
                      onClick={() => {
                        setPublishDate(null);
                        setStatus("draft");
                        setShowCalendar(false);
                      }}
                      className="w-1/2 text-red-600 py-1 text-sm"
                    >
                      حذف زمان‌ بندی
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmDate}
                      className="w-1/2 text-green-600 py-1 text-sm"
                    >
                      تایید
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-4 mt-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="status"
                  checked={status === "draft"}
                  onChange={() => {
                    setStatus("draft");
                    setPublishDate(null);
                  }}
                />
                پیش‌نویس
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="status"
                  checked={status === "published"}
                  onChange={() => {
                    setStatus("published");
                    setPublishDate(null);
                  }}
                />
                منتشرشده
              </label>
            </div>
          </div>
        </div>
      </form>

      {/* ✅ Modal */}
      {isMediaModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4">
          <div className="bg-white p-4 rounded-2xl shadow-xl w-full max-w-6xl h-[90vh] overflow-hidden relative flex flex-col">
            <div className="flex-shrink-0 flex justify-between items-center p-2 border-b">
              <h3 className="text-lg font-semibold">
                {modalMode === "gallery" && "انتخاب تصاویر و ویدیوهای گالری"}
                {modalMode === "image" && "انتخاب تصویر شاخص"}
                {modalMode === "video" && "انتخاب ویدیوی شاخص"}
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
