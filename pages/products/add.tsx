import { useState, useEffect } from 'react';
import AdminLayout from '@/layout/AdminLayout';
import InputField from '@/components/form/input/InputField';
import Label from '@/components/form/Label';
import ComponentCard from '@/components/common/ComponentCard';
import TiptapEditor from '@/components/form/editor';
import MessageModal from '@/components/ui/MessageModal';
import ImageSelector from '@/components/uppy/imageselector';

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
  priceOverridden?: boolean;
  stockOverridden?: boolean;
};
type SelectedImage = { id: string; url: string };

export default function AddProduct() {
  // Main states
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
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState('');
  const [uploadedImages, setUploadedImages] = useState<{ url: string; fileName: string }[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedImages, setSelectedImages] = useState<{ id: string; url: string }[]>([]);



  // Categories
  const [categories, setCategories] = useState<{ id: string; title: string }[]>([]);
  const [categoryId, setCategoryId] = useState('');

  // Attributes and variants
  const [attributes, setAttributes] = useState<Attribute[]>([]);
  const [variants, setVariants] = useState<Variant[]>([]);

  // Base price and stock (initialize as empty)
  const [defaultPrice, setDefaultPrice] = useState<number | ''>('');
  const [defaultStock, setDefaultStock] = useState<number | ''>('');
  const [priceInitialized, setPriceInitialized] = useState(false);
  const [stockInitialized, setStockInitialized] = useState(false);


  // Messages and loading
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showMessage, setShowMessage] = useState(false);

  // Fetch categories on mount
  useEffect(() => {
    async function fetchCats() {
      try {
        const res = await fetch('/api/product/product-categories');
        const data = await res.json();
        setCategories(data.categories || []);
      } catch (err) {
        console.error('Error fetching categories:', err);
      }
    }
    fetchCats();
  }, []);

  // Fetch attributes and generate variants when category changes
  useEffect(() => {
    if (!categoryId) {
      setAttributes([]);
      setVariants([]);
      return;
    }

    async function fetchCategoryAttributes() {
      try {
        const res = await fetch(`/api/product/${categoryId}`);
        if (!res.ok) throw new Error('Category not found or error');
        const data = await res.json();

        if (data.attributes) {
          setAttributes(data.attributes);

          // ✅ Reset default price/stock here
          setDefaultPrice('');
          setDefaultStock('');

          const newVariants = data.variants || generateVariants(data.attributes);
          setVariants(newVariants);
        } else {
          setAttributes([]);
          setVariants([]);
        }
      } catch (err) {
        console.error('Error in fetchCategoryAttributes:', err);
        setAttributes([]);
        setVariants([]);
      }
    }

    fetchCategoryAttributes();
  }, [categoryId]);


  function generateVariants(attrs: Attribute[]): Variant[] {
    if (attrs.length === 0) return [];

    const helper = (index: number, current: VariantAttribute[]): Variant[] => {
      if (index === attrs.length) {
        return [{
          attributes: current,
          price: typeof defaultPrice === 'number' && defaultPrice >= 0 ? defaultPrice : 0,
          stock: typeof defaultStock === 'number' && defaultStock >= 0 ? defaultStock : 0,
          priceOverridden: false,
          stockOverridden: false,
        }];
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
    if (typeof defaultPrice === 'number' && defaultPrice >= 0) {
      setVariants(prev =>
        prev.map(v => ({
          ...v,
          price: v.priceOverridden ? v.price : defaultPrice,
        }))
      );
    }
  }, [defaultPrice]);


  useEffect(() => {
    if (typeof defaultStock === 'number' && defaultStock >= 0) {
      setVariants(prev =>
        prev.map(v => ({
          ...v,
          stock: v.stockOverridden ? v.stock : defaultStock,
        }))
      );
    }
  }, [defaultStock]);

  // Auto-generate slug from title
  useEffect(() => {
    if (slugTouched) return;
    const s = title
      .toLowerCase()
      .replace(/[^a-z0-9؀-ۿ]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    setSlug(s);
  }, [title, slugTouched]);

  // Handle default price change
  const handleDefaultPriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setDefaultPrice(value === '' ? '' : Math.max(0, parseInt(value)));
  };

  // Handle default stock change
  const handleDefaultStockChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setDefaultStock(value === '' ? '' : Math.max(0, parseInt(value)));
  };

  // Change price of a specific variant
  const handleVariantPriceChange = (index: number, value: string) => {
    const parsed = parseInt(value);
    setVariants(prev =>
      prev.map((v, i) =>
        i === index
          ? {
            ...v,
            price: isNaN(parsed) || parsed < 0 ? (typeof defaultPrice === 'number' ? defaultPrice : 0) : parsed,
            priceOverridden: true,
          }
          : v
      )
    );
  };


  // Change stock of a specific variant
  const handleVariantStockChange = (index: number, value: string) => {
    const parsed = parseInt(value);
    setVariants(prev =>
      prev.map((v, i) =>
        i === index
          ? {
            ...v,
            stock: isNaN(parsed) || parsed < 0 ? (typeof defaultStock === 'number' ? defaultStock : 0) : parsed,
            stockOverridden: true,
          }
          : v
      )
    );
  };

  // Remove variant
  const handleRemoveVariant = (index: number) => {
    setVariants(prev => prev.filter((_, i) => i !== index));
  };


  // images controll
  const handleSelectedImagesChange = (imgs: SelectedImage[]) => {
    if (imgs.length === 1) {
      setImage(imgs[0]);
      setGallery([]);
    } else if (imgs.length > 1) {
      setGallery(imgs);
      setImage(null);
    } else {
      setImage(null);
      setGallery([]);
    }
    // Update selectedImages to keep in sync with modal state
    setSelectedImages(imgs);
  };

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

  useEffect(() => {
    setSelectedImages([...(image ? [image] : []), ...gallery]);
  }, [image, gallery]);
  const handleDeleteImage = (idToDelete: string) => {
    setGallery((prev) => prev.filter((img) => img.id !== idToDelete));
    if (image?.id === idToDelete) {
      setImage(null);
    }
    setSelectedImages((prev) => prev.filter((img) => img.id !== idToDelete));
  };



  // Submit form
  const handleSubmit = async () => {
    if (!title.trim()) {
      setMessage('عنوان را وارد کنید');
      setShowMessage(true);
      return;
    }

    if (defaultPrice === '' || defaultStock === '') {
      setMessage('لطفاً قیمت و موجودی پایه را وارد کنید');
      setShowMessage(true);
      return;
    }

    const hasInvalidVariants = variants.some(v =>
      typeof v.price !== 'number' || v.price <= 0 ||
      typeof v.stock !== 'number' || v.stock < 0
    );

    if (hasInvalidVariants) {
      setMessage('لطفاً قیمت و موجودی تمام ترکیب‌ها را بررسی کنید');
      setShowMessage(true);
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const submissionData = {
        title,
        slug,
        seoTitle: seoTitle || null,
        seoDescription: seoDescription || null,
        description: description || {},
        status: postStatus,
        publishDate: publishDate ? publishDate.toISOString() : null,
        imageUrl: image?.url || null,
        galleryUrls: gallery.map(img => img.url),
        attributes,
        variants: variants.map(v => ({
          attributes: v.attributes,
          price: Number(v.price),
          stock: Number(v.stock)
        })),
        category: {
          connect: {
            id: categoryId
          }
        }
      };

      const res = await fetch('/api/product/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submissionData),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error('API Error:', data);
        throw new Error(data.message || 'Failed to create product');
      }

      if (!data || !data.id) {
        throw new Error('Invalid response from server');
      }

      setMessage('محصول با موفقیت اضافه شد');
      setShowMessage(true);
      resetForm();
    } catch (err) {
      let errorMessage = 'مشکلی در ذخیره محصول پیش آمده';

      if (err instanceof Error) {
        errorMessage = err.message;
      }

      setMessage(`خطا: ${errorMessage}`);
      setShowMessage(true);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  // Reset form
  const resetForm = () => {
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
    setDefaultPrice('');
    setDefaultStock('');
    setCategoryId('');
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

            <div className="mt-6">
              <h2 className="text-lg font-semibold mb-2">دسته‌بندی‌ها</h2>
              <div className="flex flex-wrap gap-3">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      console.log('Selecting category:', cat.id, cat.title);
                      setCategoryId(cat.id);
                    }}
                    className={`px-4 py-2 rounded ${categoryId === cat.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                  >
                    {cat.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Base price and stock */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6">
              <div>
                <Label className="block mb-1 text-sm font-medium text-gray-700">
                  قیمت پایه برای همه ترکیب‌ها
                </Label>
                <input
                  type="number"
                  className="w-full border border-gray-300 px-4 py-2 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:outline-none text-right"
                  value={defaultPrice}
                  onChange={handleDefaultPriceChange}
                  placeholder="مثلاً 100000"
                  min="0"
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
                  onChange={handleDefaultStockChange}
                  placeholder="مثلاً 50"
                  min="0"
                />
              </div>
            </div>

            {/* Variants list */}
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
                            value={v.price}
                            onChange={(e) => handleVariantPriceChange(i, e.target.value)}
                            min="0"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            موجودی
                          </label>
                          <input
                            type="number"
                            className="w-full px-3 py-1.5 rounded border border-gray-400 focus:ring-2 focus:ring-blue-500"
                            value={v.stock}
                            onChange={(e) => handleVariantStockChange(i, e.target.value)}
                            min="0"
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

            <button
              onClick={handleSubmit}
              disabled={loading}
              className={`mt-8 bg-green-600 text-white rounded-lg px-6 py-3 font-semibold hover:bg-green-700 disabled:opacity-60 ${loading ? 'cursor-not-allowed' : ''
                }`}
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  در حال ذخیره...
                </span>
              ) : 'ذخیره محصول'}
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

        <div className="w-full md:w-1/4">
              <div>
                {message && <p className="mt-4 text-sm">{message}</p>}
                {isModalOpen && (
                  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg w-[90vw] h-[90vh] overflow-auto relative">
                      <button
                        onClick={() => setIsModalOpen(false)}
                        className="absolute top-3 right-3 text-gray-500 hover:text-black text-xl font-bold"
                        aria-label="Close"
                      >
                        ×
                      </button>
                      <ImageSelector
                        folders={folders}
                        selectedFolder={selectedFolder}
                        setSelectedFolder={setSelectedFolder}
                        selectedImages={gallery}       // your selected images array [{id,url}]
                        setSelectedImages={setGallery}
                        setIsModalOpen={setIsModalOpen}
                        multiple={true}
                        onConfirm={(selectedImages) => {
                          if (selectedImages.length > 0) {
                            setImage(selectedImages[0]);
                            setGallery(selectedImages);
                          }
                          setIsModalOpen(false);
                        }}
                      />
                    </div>
                  </div>
                )}
                {showMessage && (
                  <MessageModal
                    isOpen={showMessage}
                    onClose={() => setShowMessage(false)}
                    title="اطلاعیه"
                    size="md"
                  >
                    <p>{message}</p>
                  </MessageModal>
                )}
              </div>
            </div>
        </div>
        <div className="w-full md:w-1/4">
          <Label className=" mb-2 text-lg font-semibold text-gray-700">گالری تصاویر</Label>
          <div className="overflow-y-auto max-h-[320px] grid grid-cols-3 gap-3 p-4 border border-gray-300 rounded-lg bg-white">
            {gallery.length === 0 && (
              <p className="text-gray-400 italic text-sm col-span-3 text-center">تصویری در گالری موجود نیست.</p>
            )}
            {gallery.map((img) => {
              const isSelected = image?.id === img.id;
              return (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setImage(img)}
                  className={`group relative w-full aspect-square rounded-md overflow-hidden border transition-all duration-200
            ${isSelected ? 'border-blue-500 scale-[1.02] shadow-md' : 'border-gray-200 hover:border-gray-400'}
          `}
                  aria-label={isSelected ? "تصویر شاخص" : "انتخاب تصویر شاخص"}
                >
                  <img
                    src={img.url}
                    alt="gallery"
                    className="w-full h-full object-cover"
                    draggable={false}
                  />
                  {isSelected && (
                    <span className="absolute top-1 right-1 bg-blue-500 text-white text-[10px] px-1 rounded select-none pointer-events-none">
                      شاخص
                    </span>
                  )}
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      setGallery((prev) => prev.filter((g) => g.id !== img.id));
                      if (image?.id === img.id) setImage(null);
                    }}
                    className="absolute top-1 left-1 z-10 bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    title="حذف تصویر"
                  >
                    ×
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="mt-3 bg-gray-200 text-sm px-4 py-2 rounded hover:bg-gray-300 w-full"
          >
            انتخاب تصویر
          </button>
        </div>

    </AdminLayout>
  );
}