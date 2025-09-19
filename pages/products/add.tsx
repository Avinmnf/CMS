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
type Variant = {
  attributeValueIds: string[];
  price: number | "";
  stock: number | "";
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
export default function AddProduct() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [productSlug, setProductSlug] = useState("");
  const [status, setStatus] = useState<"draft" | "published" | "scheduled">(
    "draft"
  );
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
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

  // General page state
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectingGallery, setSelectingGallery] = useState(false);
  // Image selector state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState("");
  type SelectedImage = { id: string; url: string };
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);

  // calender
  const [publishDate, setPublishDate] = useState<Date | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [tempDate, setTempDate] = useState<Date | null>(null);
  // inuput fields
  const [inputFields, setInputFields] = useState<ProductInputFieldInput[]>([]);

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
        [attrId]: new Set(currentSet), // new reference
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

  function applyDefaultsToVariants() {
    setVariants((prev) =>
      prev.map((v) => ({
        ...v,
        price: defaultVariantPrice === "" ? v.price : defaultVariantPrice,
        stock: defaultVariantStock === "" ? v.stock : defaultVariantStock,
      }))
    );
    console.log("Applying defaults:", {
      defaultVariantPrice,
      defaultVariantStock,
    });
  }

  const isPastDate = (date: Date) => {
    const now = new Date();
    now.setHours(0, 0, 0, 0); // Compare only dates, not times
    return date < now;
  };

  const handleConfirmDate = () => {
    if (tempDate && !isPastDate(tempDate)) {
      setPublishDate(tempDate);
      setStatus("scheduled");
    }
    setShowCalendar(false);
  };

  //images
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
  // Open modal for main image
  function openMainImageSelector() {
    setSelectingGallery(false);
    setSelectedImages(imageUrl ? [{ id: imageUrl, url: imageUrl }] : []);
    setIsModalOpen(true);
  }

  // Open modal for gallery images
  function openGallerySelector() {
    setSelectingGallery(true);
    // Map galleryUrls to SelectedImage[] for selection
    const selectedImgs = galleryUrls.map((url) => ({ id: url, url }));
    setSelectedImages(selectedImgs);
    setIsModalOpen(true);
  }

  // onConfirm handler for ImageSelector:
  function handleConfirm(selected: SelectedImage[]) {
    if (selectingGallery) {
      // For gallery: update galleryUrls with selected urls
      const uniqueUrls = Array.from(new Set(selected.map((img) => img.url)));
      setGalleryUrls(uniqueUrls);
    } else {
      // For main image: just pick first
      if (selected.length > 0) setImageUrl(selected[0].url);
    }
    setIsModalOpen(false);
  }

  async function submitProduct() {
    if (!title.trim()) return alert("عنوان را وارد کنید");
    if (!selectedCategoryId) return alert("دسته بندی انتخاب کنید");

    // آماده کردن وریانت‌ها
    let finalVariants: Variant[] = [];

    if (variants.length > 0) {
      // بررسی وریانت‌ها
      if (variants.some((v) => v.price === "" || v.stock === "")) {
        return alert("قیمت و موجودی همه وریانت‌ها را وارد کنید");
      }
      finalVariants = variants.map((v) => ({
        attributeValueIds: v.attributeValueIds,
        price: Number(v.price),
        stock: Number(v.stock),
      }));
    } else if (selectedCategory?.title === "بدون دسته بندی") {
      // وریانت پیش‌فرض برای دسته بدون وریانت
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
      galleryUrls,
      variants: finalVariants,
      initialStocks: finalVariants.map((v) => v.stock),
      inputFields,
    };

    try {
      const res = await fetch("/api/product-test/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: productData }),
      });
      if (!res.ok) throw new Error(await res.text());

      setMessage("محصول جدید با موفقیت اضافه شد! انتقال به صفحه اصلی...");
      setTimeout(() => {
        router.push("/products");
      }, 2000);

      // reset form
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
    } catch (err: any) {
      alert("Error adding product: " + err.message);
    }
  }

  const selectedCategory = categories.find(
    (cat) => cat.id === selectedCategoryId
  );

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6 p-6">
        <div className="w-full md:w-3/4 space-y-6">
          <ComponentCard title="افزودن محصول جدید">
            {/* Basic inputs */}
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

            {/* Category */}
              <Label className="mb-1.5 block text-gray-700 dark:text-gray-400 font-bold text-md">دسته بندی محصول</Label>
              <select
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-2 w-full max-w-xs focus:outline-none focus:ring-1 ring-blue-300"
              >
                <option value="">انتخاب دسته بندی</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.title}
                  </option>
                ))}
              </select>

            {/* Attributes */}
            {selectedCategory && (
              <div>
                <div className="border-b">
                <Label className="mb-1.5 block text-gray-700 dark:text-gray-400 font-bold text-lg pb-2">متغیر ها</Label>
                </div>
                {selectedCategory.attributes.map((attr) => (
                  <div key={attr.id} className="mb-6">
                    <p className="font-semibold text-gray-700 my-4">{attr.name}</p>
                    <div className="flex flex-wrap gap-4">
                      {attr.values.map((val) => (
                        <label
                          key={val.id}
                          className="inline-flex items-center space-x-2 cursor-pointer select-none"
                        >
                          <input
                            type="checkbox"
                            checked={
                              selectedAttrValues[attr.id]?.has(val.id) || false
                            }
                            onChange={() => toggleAttrValue(attr.id, val.id)}
                            className="form-checkbox h-5 w-5 text-indigo-600"
                          />
                          <span>{val.value}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Default Price and Stock فقط برای دسته‌بندی بدون دسته‌بندی */}
            {selectedCategory?.title === "بدون دسته بندی" && (
              <div className=" flex items-center space-x-4">
                <Input
                  type="number"
                  value={defaultVariantPrice}
                  onChange={(e) =>
                    setDefaultVariantPrice(
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                  placeholder="قیمت پایه"
                  className="border border-gray-300 rounded-md px-3 py-2 w-36 focus:outline-none"
                />
                {defaultVariantPrice !== "" && (
                  <p className="mt-1 text-sm text-gray-600">
                    قیمت: {defaultVariantPrice.toLocaleString()} تومان
                  </p>
                )}
                <Input
                  type="number"
                  value={defaultVariantStock}
                  onChange={(e) =>
                    setDefaultVariantStock(
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                  placeholder="موجودی پایه"
                  className="border border-gray-300 rounded-md px-3 py-2 w-36 focus:outline-none"
                />
              </div>
            )}

            {/* Default Price and Stock */}
            {variants.length > 0 && (
              <div className="mt-6 flex items-center space-x-4">
                {/* Default Price Input */}
                <Input
                  type="number"
                  value={defaultVariantPrice}
                  onChange={(e) =>
                    setDefaultVariantPrice(
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                  placeholder="قیمت پایه"
                  className="border border-gray-300 rounded-md px-3 py-2 w-36 focus:outline-none"
                />
                {/* نمایش قیمت به تومان */}
                {defaultVariantPrice !== "" && (
                  <p className="mt-1 text-sm text-gray-600">
                    قیمت: {defaultVariantPrice.toLocaleString()} تومان
                  </p>
                )}

                <Input
                  type="number"
                  value={defaultVariantStock}
                  onChange={(e) =>
                    setDefaultVariantStock(
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                  placeholder="موجودی پایه"
                  className="border border-gray-300 rounded-md px-3 py-2 w-36 focus:outline-none"
                />
              </div>
            )}

            {/* Variants Table */}
            {variants.length > 0 && (
              <div className=" overflow-x-auto">
                <table className="w-full border-collapse border border-gray-300">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border border-gray-300 px-4 py-2 ">
                        شناسه
                      </th>
                      <th className="border border-gray-300 px-4 py-2 ">
                        قیمت
                      </th>
                      <th className="border border-gray-300 px-4 py-2 ">
                        موجودی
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
                              className="w-full border border-gray-300 rounded-md px-2 py-1 focus:outline-none "
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <Label>
              <div className="mt-6">
                <label className="block font-bold text-md mb-1">محتوا</label>
                <TiptapEditor value={content} onChange={setContent} />
              </div>
            </Label>
            {/* Submit Button */}
          </ComponentCard>
        </div>
        {/* Sidebar */}
        <div className="w-full md:w-1/4">
          {/* Gallery preview */}
          <div className="border p-2 py-4 rounded-xl">
            <Label className="mb-2 text-lg font-semibold text-gray-700">
              گالری تصاویر
            </Label>
            <div
              className={`w-full h-40 border-2 rounded-lg flex flex-col justify-center text-gray-500
              ${
                galleryUrls.length > 0
                  ? "border-gray-300"
                  : "border-dashed border-gray-300 hover:bg-gray-50 cursor-pointer"
              }`}
            >
              <div className="overflow-y-auto max-h-[320px] grid grid-cols-3 gap-3 p-4 rounded-lg">
                {galleryUrls.length === 0 && (
                  <p className="text-gray-400 italic text-sm col-span-3 text-center">
                    تصویری در گالری موجود نیست.
                  </p>
                )}
                {galleryUrls.map((url) => {
                  const fileName = url.split('/').pop()?.split('?')[0]; // اگر query داشته باشه حذف می‌کنه
                  const ext = fileName?.split('.').pop()?.toLowerCase();
                  const isVideo = ext === 'mp4' || ext === 'avi' || ext === 'gif';
                  const isSelected = url === imageUrl;

                  return (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setImageUrl(url)}
                      className={`group relative w-full aspect-square rounded-md overflow-hidden border transition-all duration-200
                      ${
                        isSelected
                          ? "border-blue-500 scale-[1.02] shadow-md"
                          : "border-gray-200 hover:border-gray-400"
                      }
                    `}
                      aria-label={
                        isSelected ? "تصویر شاخص" : "انتخاب تصویر شاخص"
                      }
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
                          alt="gallery"
                          width={280}
                          height={300}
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
                          setGalleryUrls((prev) =>
                            prev.filter((gUrl) => gUrl !== url)
                          );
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

            </div>
            <button
              type="button"
              onClick={() => {
                setSelectingGallery(true);
                // Prepare SelectedImages for modal: convert galleryUrls to objects
                setSelectedImages(galleryUrls.map((url) => ({ id: url, url })));
                setIsModalOpen(true);
              }}
              className="mt-3 bg-gray-200 text-sm px-4 py-2 rounded hover:bg-gray-300 w-full"
            >
              انتخاب تصاویر گالری
            </button>
          </div>

          {/*creating input fields*/}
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
                        updated[index].label = e.target.value;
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

            {/* Add new field */}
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

          {/* Post status (draft/published/scheduled) select */}
          <div className="mt-6 border border-gray-200 p-5 rounded-2xl ">
            <label className="block mb-2 font-semibold">زمان انتشار</label>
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
                        setStatus("draft"); // reset to draft on cancel scheduling
                        setShowCalendar(false);
                      }}
                      className="w-1/2 p-2 bg-stone-50 text-red-600 text-sm font-semibold rounded-b-md hover:bg-gray-100"
                    >
                      حذف زمان‌ بندی
                    </button>

                    <button
                      type="button"
                      onClick={handleConfirmDate}
                      className="w-1/2 p-2 text-green-600 text-sm bg-stone-50 font-semibold rounded-b-md hover:bg-gray-100"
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

            <div className="flex items-center gap-4 mt-4">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="radio"
                  name="status"
                  checked={status === "draft"}
                  onChange={() => {
                    setStatus("draft");
                    setPublishDate(null);
                  }}
                  className="peer hidden"
                />
                <span className="w-5 h-5 flex justify-center items-center rounded-full border-2 border-gray-400 peer-checked:border-blue-600 peer-checked:bg-blue-600 transition-colors duration-200">
                  {status === "draft" && (
                    <span className="w-3 h-3 rounded-full bg-blue-600"></span>
                  )}
                </span>
                <span className="text-gray-700 text-base">پیش نویس</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="radio"
                  name="status"
                  checked={status === "published"}
                  onChange={() => {
                    setStatus("published");
                    setPublishDate(null);
                  }}
                  className="peer hidden"
                />
                <span className="w-5 h-5 flex justify-center items-center rounded-full border-2 border-gray-400 peer-checked:border-blue-600 peer-checked:bg-blue-600 transition-colors duration-200">
                  {status === "published" && (
                    <span className="w-3 h-3 rounded-full bg-blue-600"></span>
                  )}
                </span>
                <span className="text-gray-700 text-base">منتشر شده</span>
              </label>
            </div>
            <button
              onClick={submitProduct}
              className="mt-10 w-full mx-auto block center max-w-xs bg-[#3566AB] text-white py-3 rounded-md hover:bg-blue-950"
            >
              ذخیره محصول
            </button>
          </div>
        </div>
        {/* Notifications */}
        <div className="fixed top-24 right-6 w-80 z-50 space-y-3">
          {error && (
            <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-800 shadow-lg animate-in fade-in-0 slide-in-from-right-10 duration-300">
              <p className="font-semibold text-sm">{error}</p>
            </div>
          )}
          {message && (
            <div className="p-4 rounded-lg bg-green-50 border border-green-200 text-green-800 shadow-lg animate-in fade-in-0 slide-in-from-right-10 duration-300">
              <p className="font-semibold text-sm">{message}</p>
            </div>
          )}
        </div>
        {/* Image Selector Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4">
            <div className="bg-white p-4 rounded-2xl shadow-xl w-full max-w-6xl h-[90vh] overflow-hidden relative flex flex-col">
              <div className="flex-shrink-0 flex justify-between items-center p-2 border-b">
                <h3 className="text-lg font-semibold">
                  {selectingGallery
                    ? "انتخاب تصاویر گالری"
                    : "انتخاب تصویر شاخص"}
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
      </div>
    </AdminLayout>
  );
}
