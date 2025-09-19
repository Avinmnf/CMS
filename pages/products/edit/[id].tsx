import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import AdminLayout from "@/layout/AdminLayout";
import TiptapEditor from "../../../components/form/editor";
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
export type ProductInputField = {
  id: string; // always exists when fetched
  label: string;
  placeholder?: string;
  fieldType: "text" | "textarea" | "number" | "url" | "select";
  required: "required" | "optional";
};
export type ProductInputFieldInput = {
  id?: string; // optional when creating/updating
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

  const [imageUrl, setImageUrl] = useState<string>("");
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string>("");
  const [selectedImages, setSelectedImages] = useState<
    { id: string; url: string }[]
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
const normalizedFields = inputFields.map(f => ({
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
      setGalleryUrls(product.galleryUrls || []);
      setSelectedCategoryId(product.category?.id || "");
      setProductDiscounts(product.discounts || []);
setInputFields(
  (product.inputFields ?? []).map((f: any) => ({
    id: f.id,
    label: f.label || "",        // ← make sure label is defined
    placeholder: f.placeholder || "",
    fieldType: f.fieldType || "text",
required: f.required === "optional" ? "optional" : "required",
  }))
);

console.log(product.inputFields)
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

          <Label>
            <div className="mt-6">
              <label className="block font-bold text-md mb-1">محتوا</label>
              <TiptapEditor value={content} onChange={setContent} />
            </div>
          </Label>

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
          {/* گالری تصاویر */}
          <div className="bg-white p-4 rounded-xl border">
            <h3 className="text-lg font-semibold mb-2">گالری تصاویر</h3>
            <div className="overflow-y-auto max-h-[320px] grid grid-cols-3 gap-3 p-4 rounded-lg">
              {galleryUrls.length === 0 && (
                <p className="text-gray-400 italic text-sm col-span-3 text-center">
                  تصویری در گالری موجود نیست.
                </p>
              )}
              {galleryUrls.map((url) => {
                const fileName = url.split('/').pop()?.split('?')[0]; // نام فایل واقعی بدون query
                const ext = fileName?.split('.').pop()?.toLowerCase();
                const isVideo = ext === 'mp4' || ext === 'avi' || ext === 'gif';
                const isSelected = url === imageUrl;
                return (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setImageUrl(url)}
                    className={`group relative w-full aspect-square rounded-md overflow-hidden border transition-all duration-200
          ${isSelected ? "border-blue-500 scale-[1.02] shadow-md" : "border-gray-200 hover:border-gray-400"}
        `}
                    aria-label={isSelected ? "تصویر شاخص" : "انتخاب تصویر شاخص"}
                  >
                    {isVideo ? (
                      <video
                        src={url}
                        className="w-full h-full object-cover"
                        controls
                        muted
                        loop
                      />
                    ) : (
                      <Image
                        src={url}
                        width={300}
                        height={320}
                        alt={fileName || "gallery"}
                        className="w-full h-full object-cover"
                        draggable={false}
                      />
                    )}

                    {isSelected && (
                      <span className="absolute top-1 right-1 bg-blue-500 text-white text-[10px] px-1 rounded select-none pointer-events-none">
                        شاخص
                      </span>
                    )}

                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        setGalleryUrls((prev) => prev.filter((gUrl) => gUrl !== url));
                        if (imageUrl === url) setImageUrl(""); // Clear main image if removed
                      }}
                      className="absolute top-1 left-1 z-10 bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      title="حذف تصویر"
                    >
                      &times;
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectingGallery(true);
                setSelectedImages(galleryUrls.map((url) => ({ id: url, url })));
                setIsModalOpen(true);
              }}
              className="mt-3 bg-gray-200 px-3 py-2 rounded w-full hover:bg-gray-300 text-sm"
            >
              انتخاب تصاویر گالری
            </button>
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

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4">
          <div className="bg-white p-4 rounded-2xl shadow-xl w-full max-w-6xl h-[90vh] overflow-hidden relative flex flex-col">
            <div className="flex-shrink-0 flex justify-between items-center p-2 border-b">
              <h3 className="text-lg font-semibold">
                {selectingGallery ? "انتخاب تصاویر گالری" : "انتخاب تصویر شاخص"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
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
                setIsModalOpen={setIsModalOpen}
                multiple={selectingGallery}
                onConfirm={handleConfirm}
              />
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
