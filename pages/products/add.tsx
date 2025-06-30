import { useState, useEffect } from 'react';
import AdminLayout from '@/layout/AdminLayout';
import InputField from '@/components/form/input/InputField';
import Label from '@/components/form/Label';
import ComponentCard from '@/components/common/ComponentCard';
import TiptapEditor from '@/components/form/editor';
import MessageModal from '@/components/ui/MessageModal';

type Attribute = {
  name: string;
  values: string[];
};

type VariantAttribute = {
  name: string;
  value: string;
};

type Variant = {
  attributes: VariantAttribute[];
  price: number;
  stock: number;
};

export default function AddProduct() {
  // state های اصلی
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [description, setDescription] = useState('');
  const [postStatus, setPostStatus] = useState<'draft' | 'published'>('draft');
  const [publishDate, setPublishDate] = useState<Date | null>(null);
  const [image, setImage] = useState<{ id: string; url: string } | null>(null);
  const [gallery, setGallery] = useState<{ id: string; url: string }[]>([]);

  // دسته‌بندی‌ها
  const [categories, setCategories] = useState<{ id: string; title: string }[]>([]);
  const [categoryId, setCategoryId] = useState('');

  // مشخصات و ترکیب‌ها
  const [attributes, setAttributes] = useState<Attribute[]>([]);
  const [variants, setVariants] = useState<Variant[]>([]);

  // قیمت و موجودی پایه
  const [defaultPrice, setDefaultPrice] = useState(0);
  const [defaultStock, setDefaultStock] = useState(0);

  // پیام و وضعیت لودینگ
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showMessage, setShowMessage] = useState(false);

  // واکشی دسته‌بندی‌ها فقط یکبار
  
  useEffect(() => {
    async function fetchCats() {
      try {
        const res = await fetch('/api/product-Categories');
        const data = await res.json();
        setCategories(data.categories || []);
      } catch (err) {
        console.error('Error fetching categories:', err);
      }
    }
    fetchCats();
  }, []);

  // وقتی دسته‌بندی انتخاب شد، مشخصاتش را واکشی کن و ترکیب‌ها رو بساز
  useEffect(() => {
    if (!categoryId) {
      setAttributes([]);
      setVariants([]);
      return;
    }

    async function fetchCategoryAttributes() {
      try {
        const res = await fetch(`/api/product-ategory/${categoryId}`);
        const data = await res.json();
        if (data.attributes) {
          setAttributes(data.attributes);
          const newVariants = generateVariants(data.attributes);
          setVariants(newVariants);
        } else {
          setAttributes([]);
          setVariants([]);
        }
      } catch (err) {
        console.error('خطا در دریافت مشخصات دسته‌بندی:', err);
        setAttributes([]);
        setVariants([]);
      }
    }
    fetchCategoryAttributes();
  }, [categoryId]);

  // تولید ترکیب‌ها (variant) بر اساس مشخصات
  function generateVariants(attrs: Attribute[]): Variant[] {
    if (attrs.length === 0) return [];

    const helper = (index: number, current: VariantAttribute[]): Variant[] => {
      if (index === attrs.length) {
        return [{ attributes: current, price: defaultPrice, stock: defaultStock }];
      }
      const variantsHere: Variant[] = [];
      for (const val of attrs[index].values) {
        variantsHere.push(...helper(index + 1, [...current, { name: attrs[index].name, value: val }]));
      }
      return variantsHere;
    };

    return helper(0, []);
  }

  // تولید اسلاگ خودکار اگر کاربر دستی نزده
  useEffect(() => {
    if (slugTouched) return;
    const s = title
      .toLowerCase()
      .replace(/[^a-z0-9؀-ۿ]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    setSlug(s);
  }, [title, slugTouched]);

  // آپدیت قیمت و موجودی ترکیب‌ها وقتی قیمت/موجودی پایه تغییر می‌کند (فقط در صورتی که برابر با مقدار قبلی بوده‌اند)
  useEffect(() => {
    setVariants((prev) =>
      prev.map((v) => (v.price === defaultPrice ? { ...v, price: defaultPrice } : v))
    );
  }, [defaultPrice]);

  useEffect(() => {
    setVariants((prev) =>
      prev.map((v) => (v.stock === defaultStock ? { ...v, stock: defaultStock } : v))
    );
  }, [defaultStock]);

  // تغییر قیمت یک ترکیب خاص
  const handleVariantPriceChange = (index: number, priceStr: string) => {
    const price = parseInt(priceStr);
    if (isNaN(price) || price < 0) return;
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, price } : v))
    );
  };

  // تغییر موجودی یک ترکیب خاص
  const handleVariantStockChange = (index: number, stockStr: string) => {
    const stock = parseInt(stockStr);
    if (isNaN(stock) || stock < 0) return;
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, stock } : v))
    );
  };

  // حذف ترکیب
  const handleRemoveVariant = (index: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  // ارسال داده‌ها به سرور
  const handleSubmit = async () => {
    if (!title.trim()) {
      setMessage('عنوان را وارد کنید');
      setShowMessage(true);
      return;
    }
    if (variants.length === 0) {
      setMessage('لطفاً حداقل یک ترکیب اضافه کنید');
      setShowMessage(true);
      return;
    }
    if (variants.some((v) => v.price <= 0)) {
      setMessage('لطفاً قیمت تمام ترکیب‌ها را وارد کنید');
      setShowMessage(true);
      return;
    }

    setLoading(true);
    setMessage('');
    try {
      const res = await fetch('/api/product/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          slug,
          seoTitle,
          seoDescription,
          description,
          status: postStatus,
          publishDate: publishDate ? publishDate.toISOString() : null,
          imageUrl: image?.url || '',
          galleryUrls: gallery.map((img) => img.url),
          attributes,
          variants,
          categoryId,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        setMessage('محصول با موفقیت اضافه شد');
        setShowMessage(true);

        // ریست فرم
        setTitle('');
        setSlug('');
        setSlugTouched(false);
        setSeoTitle('');
        setSeoDescription('');
        setDescription('');
        setPostStatus('draft');
        setPublishDate(null);
        setImage(null);
        setGallery([]);
        setAttributes([]);
        setVariants([]);
        setDefaultPrice(0);
        setDefaultStock(0);
        setCategoryId('');
      } else {
        setMessage(`خطا: ${data.message || 'مشکلی پیش آمده'}`);
        setShowMessage(true);
      }
    } catch (err) {
      setMessage('خطا در ارسال داده‌ها');
      setShowMessage(true);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6">
        <div className="w-full md:w-3/4">
          <ComponentCard title="افزودن محصول جدید">
            <Label>عنوان</Label>
            <InputField
              defaultValue={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <Label className="mt-4">آدرس صفحه</Label>
            <InputField
              defaultValue={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
            />

            <Label className="mt-4">عنوان سئو</Label>
            <InputField
              defaultValue={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
            />

            <Label className="mt-4">توضیحات سئو</Label>
            <InputField
              defaultValue={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
            />

            <Label className="mt-4">دسته‌بندی محصول</Label>
            <select
              className="w-full border border-gray-300 rounded px-3 py-2"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">-- انتخاب دسته‌بندی --</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.title}
                </option>
              ))}
            </select>

            {/* قیمت و موجودی پایه */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6">
              <div>
                <Label className="block mb-1 text-sm font-medium text-gray-700">
                  قیمت پایه برای همه ترکیب‌ها
                </Label>
                <input
                  type="number"
                  className="w-full border border-gray-300 px-4 py-2 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:outline-none text-right"
                  value={defaultPrice}
                  onChange={(e) => {
                    const newPrice = parseInt(e.target.value);
                    if (!isNaN(newPrice)) setDefaultPrice(newPrice);
                  }}
                  placeholder="مثلاً 100000"
                />
              </div>

              <div>
                <Label className="block mb-1 text-sm font-medium text-gray-700">
                  موجودی پایه برای همه ترکیب‌ها
                </Label>
                <input
                  type="number"
                  className="w-full border border-gray-300 px-4 py-2 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:outline-none text-right"
                  value={defaultStock}
                  onChange={(e) => {
                    const newStock = parseInt(e.target.value);
                    if (!isNaN(newStock)) setDefaultStock(newStock);
                  }}
                  placeholder="مثلاً 50"
                />
              </div>
            </div>

            {/* نمایش ترکیب‌ها */}
            {variants.length > 0 && (
              <div className="my-8">
                <h3 className="text-base font-semibold text-gray-700 mb-4">
                  لیست ترکیب‌ها
                </h3>
                <ul className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
                  {variants.map((v, i) => (
                    <li
                      key={i}
                      className="bg-white border border-gray-200 rounded-xl shadow-sm p-4"
                    >
                      <div className="flex flex-wrap gap-2 mb-3">
                        {v.attributes.map((a, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center text-sm text-blue-800 bg-blue-50 border border-blue-200 px-2 py-1 rounded-full"
                          >
                            {a.name}: {a.value}
                          </span>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            قیمت
                          </label>
                          <input
                            type="number"
                            className="w-full px-3 py-1.5 rounded border border-gray-400 focus:ring-2 focus:ring-blue-500"
                            value={v.price === 0 ? '' : v.price}
                            onChange={(e) => handleVariantPriceChange(i, e.target.value)}
                            min={0}
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            موجودی
                          </label>
                          <input
                            type="number"
                            className="w-full px-3 py-1.5 rounded border border-gray-400 focus:ring-2 focus:ring-blue-500"
                            value={v.stock === 0 ? '' : v.stock}
                            onChange={(e) => handleVariantStockChange(i, e.target.value)}
                            min={0}
                          />
                        </div>

                        <div className="flex items-end justify-end">
                          <button
                            onClick={() => handleRemoveVariant(i)}
                            className="text-red-600 hover:text-red-800 text-sm underline"
                            type="button"
                          >
                            حذف ترکیب
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Label className="mt-6">توضیحات محصول</Label>
            <TiptapEditor value={description} onChange={setDescription} />

            <div className="flex items-center gap-4 mt-4">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="radio"
                  name="postStatus"
                  checked={postStatus === 'draft'}
                  onChange={() => {
                    setPostStatus('draft');
                    setPublishDate(null);
                  }}
                  className="peer hidden"
                />
                <span className="w-5 h-5 inline-block rounded-full border border-gray-300 peer-checked:bg-blue-600 peer-checked:border-blue-600"></span>
                پیش‌نویس
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="radio"
                  name="postStatus"
                  checked={postStatus === 'published'}
                  onChange={() => setPostStatus('published')}
                  className="peer hidden"
                />
                <span className="w-5 h-5 inline-block rounded-full border border-gray-300 peer-checked:bg-blue-600 peer-checked:border-blue-600"></span>
                منتشر شده
              </label>
            </div>

            {postStatus === 'draft' && (
              <div className="mt-4">
                <Label>تاریخ انتشار برنامه‌ریزی شده (اختیاری)</Label>
                <input
                  type="datetime-local"
                  value={publishDate ? publishDate.toISOString().slice(0, 16) : ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPublishDate(val ? new Date(val) : null);
                  }}
                  className="border border-gray-300 rounded px-3 py-2 w-full"
                />
              </div>
            )}

            {/* انتخاب تصویر و گالری و ... میتونی اضافه کنی */}

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="mt-8 bg-green-600 text-white rounded-lg px-6 py-3 font-semibold hover:bg-green-700 disabled:opacity-60"
              type="button"
            >
              {loading ? 'در حال ذخیره...' : 'ذخیره محصول'}
            </button>

            {showMessage && (
              <div
                role="alert"
                className="fixed bottom-5 left-5 bg-green-600 text-white px-6 py-3 rounded shadow-lg z-50"
              >
                {message}
                <button
                  className="mr-4 text-xl font-bold"
                  onClick={() => setShowMessage(false)}
                  aria-label="بستن پیام"
                  type="button"
                >
                  &times;
                </button>
              </div>
            )}
          </ComponentCard>
        </div>

        {/* سمت راست میتونی بخش تصویر، آپلود، پیش‌نمایش و ... اضافه کنی */}
        <div className="w-full md:w-1/4">
          {/* Placeholder */}
        </div>
      </div>
    </AdminLayout>
  );
}
