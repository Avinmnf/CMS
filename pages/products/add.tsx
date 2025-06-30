import { useState, useEffect } from 'react';
import AdminLayout from '@/layout/AdminLayout';
import InputField from '@/components/form/input/InputField';
import Label from '@/components/form/Label';
import ComponentCard from '@/components/common/ComponentCard';
import TiptapEditor from '@/components/form/editor';
import ImageSelector from '@/components/uppy/imageselector';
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
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [seoTitle, setSeoTitle] = useState('');
  const [description, setDescription] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [image, setImage] = useState<{ id: string; url: string } | null>(null);
  const [gallery, setGallery] = useState<{ id: string; url: string }[]>([]);
  const [attributes, setAttributes] = useState<Attribute[]>([]);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('');
  const [folders, setFolders] = useState<string[]>([]);
  const [defaultPrice, setDefaultPrice] = useState(0);
  const [defaultStock, setDefaultStock] = useState(0);
  const [uploadedImages, setUploadedImages] = useState<{ url: string; fileName: string }[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedImages, setSelectedImages] = useState<{ id: string; url: string }[]>([]);
  const [showMessage, setShowMessage] = useState(false);
  const [postStatus, setPostStatus] = useState<'draft' | 'published'>('draft');
  const [publishDate, setPublishDate] = useState<Date | null>(null);
  const [variantSearch, setVariantSearch] = useState('');

  const [categories, setCategory] = useState<{ id: string; title: string }[]>([]);
  const [categoryId, setCategoryId] = useState('');

  const fetchCats = () => {
    fetch('/api/product-category-create', {
      method: 'GET', // your API handler accepts GET
    })
      .then((res) => res.json())
      .then((data) => setCategory(data.categories))
      .catch((err) => console.error('Error loading categories:', err));
  };

  useEffect(() => {
    fetchCats();
  }, []);

  useEffect(() => {
    if (!categoryId) return;

    async function fetchCategoryAttributes() {
      const res = await fetch(`/api/product-category/${categoryId}`);
      const data = await res.json();
      if (data.attributes) {
        setAttributes(data.attributes);
        const newVariants = generateVariants(data.attributes);
        setVariants(newVariants);
      }
    }

    fetchCategoryAttributes();
  }, [categoryId]);

  // Generate slug from title only if slug is not manually edited
  useEffect(() => {
    if (slugTouched) return;
    const s = title
      .toLowerCase()
      .replace(/[^a-z0-9؀-ۿ]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    setSlug(s);
  }, [title, slugTouched]);

  // Utility: Cartesian product of attribute values to generate variants
  function generateVariants(attrs: Attribute[]): Variant[] {
    if (attrs.length === 0) return [];

    // recursive helper to generate combinations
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

  useEffect(() => {
    // fetch folders on mount once
    async function fetchFolders() {
      const res = await fetch('/api/folders');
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
      const res = await fetch(`/api/gallery-images?folder=${encodeURIComponent(selectedFolder)}`);
      const data = await res.json();
      setUploadedImages(data.images || []);
      // remove setFolders here, folders come from separate call above
    }

    fetchGalleryData();
  }, [isModalOpen, selectedFolder]);

  const handleDeleteImage = (idToDelete: string) => {
    setGallery((prev) => prev.filter((img) => img.id !== idToDelete));
    if (image?.id === idToDelete) {
      setImage(null);
    }
    setSelectedImages((prev) => prev.filter((img) => img.id !== idToDelete));
  };

  // Handle variant price change
  const handleVariantPriceChange = (index: number, priceStr: string) => {
    const price = parseInt(priceStr);
    if (isNaN(price) || price < 0) return;
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, price } : v))
    );
  };
  // Handle variant stock change
  const handleVariantStockChange = (index: number, stockStr: string) => {
    const stock = parseInt(stockStr);
    if (isNaN(stock) || stock < 0) return;
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, stock } : v))
    );
  };

  // Remove variant manually (optional)
  const handleRemoveVariant = (index: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  // Update variants price if defaultPrice changes and variant price === old defaultPrice
  useEffect(() => {
    setVariants((prev) =>
      prev.map((v) => (v.price === defaultPrice ? { ...v, price: defaultPrice } : v))
    );
  }, [defaultPrice]);

  // Update variants stock if defaultStock changes and variant stock === old defaultStock
  useEffect(() => {
    setVariants((prev) =>
      prev.map((v) => (v.stock === defaultStock ? { ...v, stock: defaultStock } : v))
    );
  }, [defaultStock]);

  // Toggle attribute values for selection UI
  const toggleAttributeValue = (attrIndex: number, value: string) => {
    const updatedAttributes = [...attributes];
    const currentValues = new Set(updatedAttributes[attrIndex].values);

    if (currentValues.has(value)) {
      currentValues.delete(value);
    } else {
      currentValues.add(value);
    }

    updatedAttributes[attrIndex].values = Array.from(currentValues);
    setAttributes(updatedAttributes);
    const newVariants = generateVariants(updatedAttributes);
    setVariants(newVariants);
  };

  const handleSubmit = async () => {
    if (!title) {
      setMessage('عنوان را وارد کنید');
      return;
    }
    if (variants.length === 0) {
      setMessage('Please add at least one variant');
      return;
    }
    if (variants.some((v) => v.price <= 0)) {
      setMessage('Please set price for all variants');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const currentStatus = postStatus as 'draft' | 'published';

      const res = await fetch('/api/product/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          slug,
          seoTitle,
          seoDescription,
          description,
          status: currentStatus,
          imageUrl: image?.url || '', // extract url only
          galleryUrls: gallery.map((img) => img.url), // extract URLs from gallery
          attributes,
          variants,
          publishDate: publishDate ? publishDate.toISOString() : null,
          categoryId,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage('محصول جدید اضافه شد');
        setShowMessage(true);
        // Reset form
        setTitle('');
        setSlug('');
        setSlugTouched(false);
        setSeoTitle('');
        setSeoDescription('');
        setDescription('');
        setStatus('draft');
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
        setMessage(`❌ Failed: ${data.message || 'Unknown error'}`);
      }
    } catch (err) {
      setMessage('❌ Failed to create product');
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
            <Label>عنوان </Label>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6">
              {/* Base Price */}
              <div>
                <Label className="block mb-1 text-sm font-medium text-gray-700">
                  قیمت پایه برای همه‌ی ترکیب‌ها
                </Label>
                <input
                  type="number"
                  className="w-full border border-gray-300 px-4 py-2 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:outline-none text-right"
                  value={defaultPrice}
                  onChange={(e) => {
                    const newPrice = parseInt(e.target.value);
                    if (!isNaN(newPrice)) {
                      setDefaultPrice(newPrice);
                      // You can optionally update all variants with old defaultPrice here if needed
                    }
                  }}
                  placeholder="مثلاً 100000"
                />
                <p className="text-gray-400 text-xs mt-1">
                  این قیمت روی تمام ترکیب‌هایی که قیمتشان برابر با مقدار فعلی
                  است اعمال می‌شود.
                </p>
              </div>

              {/* Base Stock */}
              <div>
                <Label className="block mb-1 text-sm font-medium text-gray-700">
                  موجودی پایه برای همه‌ی ترکیب‌ها
                </Label>
                <input
                  type="number"
                  className="w-full border border-gray-300 px-4 py-2 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:outline-none text-right"
                  value={defaultStock}
                  onChange={(e) => {
                    const newstock = parseInt(e.target.value);
                    if (!isNaN(newstock)) {
                      setDefaultStock(newstock);
                      // You can optionally update all variants with old defaultStock here if needed
                    }
                  }}
                  placeholder="مثلاً 50"
                />
                <p className="text-gray-400 text-xs mt-1">
                  این موجودی روی تمام ترکیب‌هایی که موجودی فعلی‌شان برابر است،
                  اعمال می‌شود.
                </p>
              </div>
            </div>

            {variants.length > 0 && (
              <div className="my-8">
                <div className="flex justify-between">
                  <h3 className="text-base font-semibold text-gray-700">
                    لیست موجودی‌ها
                  </h3>
                  <input
                    type="text"
                    className="mb-4 w-1/3 px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                    placeholder="جستجو در ترکیب‌ها (مثلاً قرمز یا بزرگ)"
                    value={variantSearch}
                    onChange={(e) => setVariantSearch(e.target.value)}
                  />
                </div>
                <ul className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                  {variants
                    .filter((v) =>
                      v.attributes.some(
                        (attr) =>
                          attr.value
                            .toLowerCase()
                            .includes(variantSearch.toLowerCase()) ||
                          attr.name
                            .toLowerCase()
                            .includes(variantSearch.toLowerCase())
                      )
                    )
                    .map((v, i) => (
                      <li
                        key={i}
                        className="bg-white border border-gray-200 rounded-xl shadow-sm p-4 transition hover:shadow-md"
                      >
                        {/* Attributes */}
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

                        {/* Price and Stock Inputs */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                          {/* Price */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              قیمت
                            </label>
                            <input
                              type="number"
                              className={`w-full px-3 py-1.5 rounded border focus:ring-2 focus:ring-blue-500 ${
                                v.price === defaultPrice
                                  ? 'text-gray-500 border-gray-300'
                                  : 'text-black border-gray-400'
                              }`}
                              placeholder="قیمت"
                              value={v.price === 0 ? '' : v.price}
                              onChange={(e) =>
                                handleVariantPriceChange(i, e.target.value)
                              }
                              min={0}
                              title="قیمت ترکیب محصول"
                            />
                          </div>

                          {/* Stock */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              موجودی
                            </label>
                            <input
                              type="number"
                              className={`w-full px-3 py-1.5 rounded border focus:ring-2 focus:ring-blue-500 ${
                                v.stock === 0
                                  ? 'border-red-400 text-red-600'
                                  : 'border-gray-400'
                              }`}
                              placeholder="موجودی"
                              value={v.stock === 0 ? '' : v.stock}
                              onChange={(e) =>
                                handleVariantStockChange(i, e.target.value)
                              }
                              min={0}
                              title="تعداد موجودی این ترکیب"
                            />
                          </div>

                          {/* Remove Button */}
                          <div className="flex items-end justify-end">
                            <button
                              onClick={() => handleRemoveVariant(i)}
                              className="text-red-600 hover:text-red-800 text-sm underline"
                              type="button"
                              title="حذف ترکیب"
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
            <div className="border rounded-2xl p-4 bg-white">
              <Label className="block mb-3 text-base font-semibold text-gray-800">
                انتخاب مقادیر برای مشخصات
              </Label>

              {attributes.map((attr, attrIndex) => (
                <div key={attr.name} className="mb-4">
                  <h4 className="text-sm font-semibold mb-2">{attr.name}</h4>
                  <div className="flex flex-wrap gap-2">
                    {attr.values.map((value) => {
                      const isSelected = attributes[attrIndex].values.includes(value);
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => toggleAttributeValue(attrIndex, value)}
                          className={`px-3 py-1 rounded-full border text-sm ${
                            isSelected
                              ? 'bg-blue-600 text-white border-blue-700'
                              : 'bg-gray-100 text-gray-700 border-gray-300'
                          }`}
                        >
                          {value}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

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

            {/* Optional Publish Date Picker */}
            {postStatus === 'draft' && (
              <div className="mt-4">
                <Label>تاریخ انتشار برنامه‌ریزی شده (اختیاری)</Label>
                <input
                  type="datetime-local"
                  value={
                    publishDate
                      ? publishDate.toISOString().slice(0, 16)
                      : ''
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    setPublishDate(val ? new Date(val) : null);
                  }}
                  className="border border-gray-300 rounded px-3 py-2 w-full"
                />
              </div>
            )}

            <div className="mt-8">
              <Label>تصویر اصلی محصول</Label>
              {image ? (
                <div className="relative inline-block">
                  <img
                    src={image.url}
                    alt="تصویر محصول"
                    className="max-w-xs rounded-lg border"
                  />
                  <button
                    onClick={() => setImage(null)}
                    className="absolute top-1 right-1 text-white bg-red-600 rounded-full p-1 hover:bg-red-700"
                    type="button"
                    title="حذف تصویر"
                  >
                    ×
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="mt-3 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  type="button"
                >
                  انتخاب تصویر اصلی
                </button>
              )}
            </div>

            <div className="mt-6">
              <Label>گالری تصاویر</Label>
              <div className="flex flex-wrap gap-3 mt-2">
                {gallery.map((img) => (
                  <div key={img.id} className="relative inline-block">
                    <img
                      src={img.url}
                      alt="گالری"
                      className="w-24 h-24 object-cover rounded-lg border"
                    />
                    <button
                      onClick={() => handleDeleteImage(img.id)}
                      className="absolute top-1 right-1 text-white bg-red-600 rounded-full p-1 hover:bg-red-700"
                      type="button"
                      title="حذف تصویر از گالری"
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="flex items-center justify-center w-24 h-24 border border-dashed rounded-lg border-gray-400 hover:border-blue-600 cursor-pointer text-gray-500 hover:text-blue-600"
                  type="button"
                  title="افزودن تصاویر به گالری"
                >
                  +
                </button>
              </div>
            </div>

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="mt-8 bg-green-600 text-white rounded-lg px-6 py-3 font-semibold hover:bg-green-700 disabled:opacity-60"
              type="button"
            >
              {loading ? 'در حال ذخیره...' : 'ذخیره محصول'}
            </button>
          </ComponentCard>
        </div>

        {/* Image Selector Modal */}
        {isModalOpen && (
          <MessageModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title="انتخاب تصاویر"
            size="xl"
          >
            <div className="mb-4">
              <label htmlFor="folder-select" className="block mb-1 font-semibold">
                انتخاب پوشه
              </label>
              <select
                id="folder-select"
                className="w-full border border-gray-300 rounded px-3 py-2"
                value={selectedFolder}
                onChange={(e) => setSelectedFolder(e.target.value)}
              >
                {folders.map((folder) => (
                  <option key={folder} value={folder}>
                    {folder}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-4 max-h-[400px] overflow-y-auto">
              {uploadedImages.map((img) => {
                const isSelected = selectedImages.some((i) => i.url === img.url);
                return (
                  <div
                    key={img.url}
                    className={`cursor-pointer rounded overflow-hidden border ${
                      isSelected
                        ? 'border-blue-600 ring-2 ring-blue-600'
                        : 'border-gray-300'
                    }`}
                    onClick={() => {
                      if (isSelected) {
                        setSelectedImages((prev) =>
                          prev.filter((i) => i.url !== img.url)
                        );
                      } else {
                        setSelectedImages((prev) => [...prev, { id: img.url, url: img.url }]);
                      }
                    }}
                    title={img.fileName}
                  >
                    <img
                      src={img.url}
                      alt={img.fileName}
                      className="w-full h-24 object-cover"
                    />
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex justify-end gap-4">
              <button
                type="button"
                onClick={() => {
                  // Add selected images to gallery
                  setGallery((prev) => {
                    const newImgs = selectedImages.filter(
                      (sel) => !prev.some((g) => g.url === sel.url)
                    );
                    return [...prev, ...newImgs];
                  });
                  // If only one selected and no main image, set it
                  if (!image && selectedImages.length === 1) {
                    setImage(selectedImages[0]);
                  }
                  setSelectedImages([]);
                  setIsModalOpen(false);
                }}
                className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
              >
                افزودن به محصول
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedImages([]);
                  setIsModalOpen(false);
                }}
                className="bg-gray-300 text-gray-700 px-4 py-2 rounded hover:bg-gray-400"
              >
                انصراف
              </button>
            </div>
          </MessageModal>
        )}

        {/* Show messages */}
        {showMessage && (
          <div
            role="alert"
            className="fixed bottom-5 left-5 bg-green-600 text-white px-6 py-3 rounded shadow-lg z-50"
          >
            {message}
            <button
              className="mr-4 text-white font-bold"
              onClick={() => setShowMessage(false)}
              aria-label="Close message"
            >
              ×
            </button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
