'use client';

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

export default function EditProductPage() {
  const router = useRouter();
  const { id: productId } = router.query;

  // پایه فرم
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [status, setStatus] = useState<"draft" | "published" | "scheduled">("draft");

  // دسته‌بندی و ویژگی‌ها
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [selectedAttrValues, setSelectedAttrValues] = useState<Record<string, Set<string>>>({});

  // واریانت‌ها و تخفیف‌ها
  const [variants, setVariants] = useState<Variant[]>([]);
  const [initialVariants, setInitialVariants] = useState<Variant[]>([]);
  const [productDiscounts, setProductDiscounts] = useState<DiscountInput[]>([]);

  // تصاویر
  const [imageUrl, setImageUrl] = useState("");
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string>("");
  const [selectedImages, setSelectedImages] = useState<{ id: string; url: string }[]>([]);
  const [selectingGallery, setSelectingGallery] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // تاریخ انتشار
  const [publishDate, setPublishDate] = useState<Date | null>(null);
  const [tempDate, setTempDate] = useState<Date | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);

  const selectedCategory = categories.find(cat => cat.id === selectedCategoryId);

  // ========================== FETCH DATA ==========================
  useEffect(() => {
    fetch("/api/product-test/categories")
      .then(res => res.json())
      .then(data => setCategories(data.categories ?? []));
  }, []);

  useEffect(() => {
    fetch("/api/folders")
      .then(res => res.json())
      .then(data => {
        setFolders(data.folders ?? []);
        setSelectedFolder(data.folders?.[0] ?? "");
      });
  }, []);

  useEffect(() => {
    if (!productId) return;
    async function fetchProduct() {
      const res = await fetch("/api/product-test/products");
      const json = await res.json();
      const product = json.products.find((p: any) => p.id === productId);
      if (!product) return setMessage("❌ محصول پیدا نشد");

      // داده‌های پایه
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
      setPublishDate(product.publishDate ? new Date(product.publishDate) : null);

      // ویژگی‌ها
      const attrMap: Record<string, Set<string>> = {};
      product.variants?.forEach((variant: any) => {
        variant.attributeValues.forEach((av: any) => {
          if (!attrMap[av.attribute.id]) attrMap[av.attribute.id] = new Set();
          attrMap[av.attribute.id].add(av.id);
        });
      });
      setSelectedAttrValues(attrMap);

      // واریانت‌ها
      const restoredVariants: Variant[] = product.variants.map((variant: any) => ({
        id: variant.id,
        attributeValueIds: variant.attributeValues.map((av: any) => av.id),
        price: variant.price,
        stock: variant.stock,
        discounts: variant.discounts || [],
      }));
      setVariants(restoredVariants);
      setInitialVariants(restoredVariants);
    }
    fetchProduct();
  }, [productId]);

  // ========================== واریانت‌ها ==========================
  useEffect(() => {
    if (!selectedCategoryId) return setVariants([]);
    const attrValuesArrays = Object.values(selectedAttrValues).map(s => Array.from(s));
    const activeValues = attrValuesArrays.filter(a => a.length > 0);
    if (activeValues.length === 0) return setVariants([]);

    const combos = cartesian(activeValues);
    const variantMap = new Map<string, Variant>();
    initialVariants.forEach(v => variantMap.set([...v.attributeValueIds].sort().join(","), v));

    const newVariants: Variant[] = combos.map(combo => {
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

  const cartesian = (arrays: string[][]) =>
    arrays.reduce((a, b) => a.flatMap(d => b.map(e => [...d, e])), [[]] as string[][]);

  const toggleAttrValue = (attrId: string, valId: string) => {
    setSelectedAttrValues(prev => {
      const prevSet = prev[attrId] ?? new Set();
      const newSet = new Set(prevSet);
      if (newSet.has(valId)) newSet.delete(valId);
      else newSet.add(valId);
      return { ...prev, [attrId]: newSet };
    });
  };

  // ========================== مدیریت واریانت‌ها ==========================
  const updateVariantField = (index: number, field: "price" | "stock", value: string) => {
    setVariants(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value === "" ? 0 : Number(value) };
      return updated;
    });
  };

  // ========================== مدیریت تخفیف‌ها ==========================
  const addProductDiscount = () => {
    setProductDiscounts(prev => [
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
  const updateProductDiscount = (index: number, field: keyof DiscountInput, value: any) => {
    setProductDiscounts(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };
  const removeProductDiscount = (index: number) =>
    setProductDiscounts(prev => prev.filter((_, i) => i !== index));

  const addVariantDiscount = (variantIndex: number) => {
    setVariants(prev => {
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
  const updateVariantDiscount = (variantIndex: number, discountIndex: number, field: keyof DiscountInput, value: any) => {
    setVariants(prev => {
      const updated = [...prev];
      const variant = { ...updated[variantIndex] };
      const discounts = [...(variant.discounts || [])];
      discounts[discountIndex] = { ...discounts[discountIndex], [field]: value };
      variant.discounts = discounts;
      updated[variantIndex] = variant;
      return updated;
    });
  };
  const removeVariantDiscount = (variantIndex: number, discountIndex: number) => {
    setVariants(prev => {
      const updated = [...prev];
      const variant = { ...updated[variantIndex] };
      variant.discounts = (variant.discounts || []).filter((_, i) => i !== discountIndex);
      updated[variantIndex] = variant;
      return updated;
    });
  };

  // ========================== مدیریت تصاویر ==========================
  const handleConfirm = (selected: { id: string; url: string }[]) => {
    if (selectingGallery) {
      const uniqueUrls = Array.from(new Set(selected.map(img => img.url)));
      setGalleryUrls(uniqueUrls);
    } else if (selected.length > 0) {
      setImageUrl(selected[0].url);
    }
    setIsModalOpen(false);
  };

  // ========================== SUBMIT ==========================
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
            publishDate: publishDate?.toISOString() || null,
            selectedCategoryId,
            imageUrl,
            galleryUrls,
            variants,
            discounts: productDiscounts,
          },
        }),
      });
      const result = await response.json();
      if (!response.ok) setMessage("خطا: " + (result.error || "نامشخص"));
      else {
        setMessage("✅ محصول با موفقیت به‌روزرسانی شد!");
        setTimeout(() => router.push("/products"), 1500);
      }
    } catch (err) {
      console.error(err);
      setMessage("❌ خطا در ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  };

  // ========================== RETURN JSX ==========================
  return (
    <AdminLayout>
      <form onSubmit={handleSubmit} className="flex flex-col lg:flex-row gap-6 p-6">
        <div className="w-full lg:w-2/3 bg-white p-6 rounded-xl border space-y-6">
          <h2 className="text-2xl font-bold">ویرایش محصول</h2>

          {/* عنوان، اسلاگ، سئو و توضیحات */}
          <Label>عنوان</Label>
          <input className="w-full border p-2 rounded" value={title} onChange={e => setTitle(e.target.value)} />

          <Label>آدرس صفحه</Label>
          <input className="w-full border p-2 rounded" value={slug} onChange={e => setSlug(e.target.value)} />

          <Label>عنوان سئو</Label>
          <input className="w-full border p-2 rounded" value={seoTitle} onChange={e => setSeoTitle(e.target.value)} />

          <Label>توضیحات کوتاه</Label>
          <textarea className="w-full border p-2 rounded" value={description} onChange={e => setDescription(e.target.value)} />

          <Label>توضیحات سئو</Label>
          <textarea className="w-full border p-2 rounded" value={seoDescription} onChange={e => setSeoDescription(e.target.value)} />

          {/* دسته‌بندی */}
          <Label>دسته‌بندی</Label>
          <select
            className="border border-gray-300 rounded-md px-3 py-2 w-full max-w-xs focus:outline-none focus:ring-1 ring-blue-300"
            value={selectedCategoryId}
            onChange={e => setSelectedCategoryId(e.target.value)}
          >
            <option value="">-- انتخاب --</option>
            {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.title}</option>)}
          </select>

          {/* ویژگی‌ها */}
          {selectedCategory?.attributes.map(attr => (
            <div key={attr.id}>
              <Label>{attr.name}</Label>
              <div className="flex gap-2 flex-wrap">
                {attr.values.map(val => (
                  <button
                    type="button"
                    key={val.id}
                    onClick={() => toggleAttrValue(attr.id, val.id)}
                    className={`px-3 py-1 border rounded ${selectedAttrValues[attr.id]?.has(val.id) ? "bg-blue-500 text-white" : "bg-gray-100"}`}
                  >
                    {val.value}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {/* واریانت‌ها */}
          {variants.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-bold text-lg">واریانت‌ها</h3>
              {variants.map((v, idx) => (
                <div key={idx} className="flex gap-3 items-center flex-wrap">
                  <span>{v.attributeValueIds.join(", ")}</span>
                  <input type="number" placeholder="قیمت" value={v.price} onChange={e => updateVariantField(idx, "price", e.target.value)} className="border p-1 rounded w-20" />
                  <input type="number" placeholder="موجودی" value={v.stock} onChange={e => updateVariantField(idx, "stock", e.target.value)} className="border p-1 rounded w-20" />
                  <button type="button" onClick={() => addVariantDiscount(idx)} className="text-sm text-blue-600">افزودن تخفیف</button>
                  {v.discounts?.map((d, di) => (
                    <div key={di} className="flex gap-1 items-center">
                      <input type="text" placeholder="عنوان" value={d.title} onChange={e => updateVariantDiscount(idx, di, "title", e.target.value)} className="border p-1 rounded w-24" />
                      <input type="number" placeholder="٪" value={d.percentage} onChange={e => updateVariantDiscount(idx, di, "percentage", Number(e.target.value))} className="border p-1 rounded w-16" />
                      <button type="button" onClick={() => removeVariantDiscount(idx, di)} className="text-red-500">❌</button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {/* توضیحات اصلی */}
          <Label>توضیحات اصلی</Label>
          <TiptapEditor value={content} onChange={setContent} />

          {/* دکمه ذخیره */}
          <button type="submit" disabled={loading} className="px-4 py-2 bg-green-500 text-white rounded">
            {loading ? "در حال ذخیره..." : "ذخیره"}
          </button>

          {message && <p>{message}</p>}
        </div>

        {/* ستون سمت راست: تصاویر و گالری */}
        <div className="w-full lg:w-1/3 space-y-4">
          <Label>تصویر شاخص</Label>
          {imageUrl && <Image src={imageUrl} alt="" width={200} height={200} />}
          <button type="button" onClick={() => { setSelectingGallery(false); setIsModalOpen(true); }} className="px-2 py-1 border rounded">انتخاب تصویر</button>

          <Label>گالری</Label>
          <div className="flex gap-2 flex-wrap">
            {galleryUrls.map((url, idx) => <Image key={idx} src={url} alt="" width={60} height={60} />)}
          </div>
          <button type="button" onClick={() => { setSelectingGallery(true); setIsModalOpen(true); }} className="px-2 py-1 border rounded">انتخاب گالری</button>
        </div>

      </form>

      {isModalOpen && (
    <ImageSelector
      folders={folders}
      selectedFolder={selectedFolder}
      setSelectedFolder={setSelectedFolder}
      selectedImages={selectedImages}
      setSelectedImages={setSelectedImages}
      setIsModalOpen={setIsModalOpen}
      multiple={true}
      onConfirm={handleConfirm}
    />


      )}
    </AdminLayout>
  );
}
