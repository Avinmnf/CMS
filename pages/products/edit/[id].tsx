import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation'; // یا useParams اگر از next 13 app router استفاده میکنی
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

type ImageType = { id: string; url: string };

export default function EditProduct() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const productId = searchParams.get('id'); // فرض می‌کنیم آیدی محصول را از query میگیریم

  // استیت‌ها
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [description, setDescription] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [image, setImage] = useState<ImageType | null>(null);
  const [gallery, setGallery] = useState<ImageType[]>([]);
  const [attributes, setAttributes] = useState<Attribute[]>([]);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showMessage, setShowMessage] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState('');
  const [folders, setFolders] = useState<string[]>([]);
  const [defaultPrice, setDefaultPrice] = useState(0);
  const [postStatus, setPostStatus] = useState<'draft' | 'published'>('draft');

  // ایجاد اسلاگ اتوماتیک بر اساس عنوان
  useEffect(() => {
    if (!slug) {
      const s = title
        .toLowerCase()
        .replace(/[^a-z0-9؀-ۿ]+/g, '-')
        .replace(/(^-|-$)+/g, '');
      setSlug(s);
    }
  }, [title]);

  // گرفتن فولدرها
  useEffect(() => {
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

  // گرفتن اطلاعات محصول برای ادیت
  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    fetch(`/api/product/${productId}`)
      .then(res => res.json())
      .then(data => {
        if (data.product) {
          const p = data.product;
          setTitle(p.title || '');
          setSlug(p.slug || '');
          setSeoTitle(p.seoTitle || '');
          setSeoDescription(p.seoDescription || '');
          setDescription(p.description || '');
          setStatus(p.status || 'draft');
          setPostStatus(p.status || 'draft');
          setImage(p.image || null);
          setGallery(p.gallery || []);
          setAttributes(p.attributes || []);
          setVariants(p.variants || []);
          if (p.variants && p.variants.length > 0) {
            setDefaultPrice(p.variants[0].price || 0);
          }
        }
      })
      .catch(() => setMessage('خطا در بارگذاری اطلاعات محصول'))
      .finally(() => setLoading(false));
  }, [productId]);

  // تولید ترکیب واریانت‌ها از اتریبیوت‌ها
  function generateVariants(attrs: Attribute[]): Variant[] {
    if (attrs.length === 0) return [];

    const helper = (index: number, current: VariantAttribute[]): Variant[] => {
      if (index === attrs.length) {
        return [{ attributes: current, price: defaultPrice, stock: 0 }];
      }
      const variantsHere: Variant[] = [];
      for (const val of attrs[index].values) {
        variantsHere.push(...helper(index + 1, [...current, { name: attrs[index].name, value: val }]));
      }
      return variantsHere;
    };

    return helper(0, []);
  }

  // اضافه کردن اتریبیوت جدید
  const [newAttrName, setNewAttrName] = useState('');
  const [newAttrValuesRaw, setNewAttrValuesRaw] = useState('');

  const handleAddAttribute = () => {
    const name = newAttrName.trim();
    if (!name) return;
    const values = newAttrValuesRaw
      .split(',')
      .map(v => v.trim())
      .filter(v => v !== '');
    if (values.length === 0) return;

    if (attributes.some(attr => attr.name.toLowerCase() === name.toLowerCase())) {
      alert('نام مشخصه تکراری است');
      return;
    }

    const newAttributes = [...attributes, { name, values }];
    setAttributes(newAttributes);

    const newVariants = generateVariants(newAttributes);

    // نگهداری قیمت قبلی اگر ممکن بود
    const mergedVariants = newVariants.map((nv) => {
      const found = variants.find((v) =>
        v.attributes.length === nv.attributes.length &&
        v.attributes.every((a, i) => a.name === nv.attributes[i].name && a.value === nv.attributes[i].value)
      );
      return found ? { ...nv, price: found.price, stock: found.stock } : nv;
    });

    setVariants(mergedVariants);
    setNewAttrName('');
    setNewAttrValuesRaw('');
  };

  // تغییر قیمت یک واریانت
  const handleVariantPriceChange = (index: number, priceStr: string) => {
    const price = parseInt(priceStr);
    if (isNaN(price) || price < 0) return;
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, price } : v))
    );
  };

  // تغییر موجودی یک واریانت
  const handleVariantStockChange = (index: number, stockStr: string) => {
    const stock = parseInt(stockStr);
    if (isNaN(stock) || stock < 0) return;
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, stock } : v))
    );
  };

  // حذف اتریبیوت و بازسازی واریانت‌ها
  const handleRemoveAttribute = (attrName: string) => {
    const filteredAttrs = attributes.filter(a => a.name !== attrName);
    setAttributes(filteredAttrs);

    const newVariants = generateVariants(filteredAttrs);

    const mergedVariants = newVariants.map((nv) => {
      const found = variants.find((v) =>
        v.attributes.length === nv.attributes.length &&
        v.attributes.every((a, i) => a.name === nv.attributes[i].name && a.value === nv.attributes[i].value)
      );
      return found ? { ...nv, price: found.price, stock: found.stock } : nv;
    });

    setVariants(mergedVariants);
  };

  // حذف واریانت
  const handleRemoveVariant = (index: number) => {
    setVariants(prev => prev.filter((_, i) => i !== index));
  };

  // ذخیره تغییرات (ادیت یا افزودن)
  const handleSubmit = async () => {
    if (!title) {
      setMessage('عنوان را وارد کنید');
      setShowMessage(true);
      return;
    }
    if (variants.length === 0) {
      setMessage('حداقل یک نوع ترکیبی اضافه کنید');
      setShowMessage(true);
      return;
    }
    if (variants.some(v => v.price <= 0)) {
      setMessage('قیمت تمام ترکیب‌ها باید بیشتر از صفر باشد');
      setShowMessage(true);
      return;
    }

    setLoading(true);
    setMessage('');

    const payload = {
      title,
      slug,
      seoTitle,
      seoDescription,
      description,
      status: postStatus,
      imageId: image?.id || null,
      galleryIds: gallery.map(img => img.id),
      attributes,
      variants,
    };

    try {
      const url = productId ? `/api/product/update?id=${productId}` : '/api/product/create';
      const method = productId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage(productId ? 'محصول با موفقیت ویرایش شد' : 'محصول جدید اضافه شد');
        setShowMessage(true);
        if (!productId) {
          // بعد از ایجاد جدید، فرم را ریست کن
          setTitle('');
          setSlug('');
          setSeoTitle('');
          setSeoDescription('');
          setDescription('');
          setStatus('draft');
          setImage(null);
          setGallery([]);
          setAttributes([]);
          setVariants([]);
          setPostStatus('draft');
        } else {
          // بعد از ادیت میتونی ریدایرکت کنی یا کاری انجام بدی
          router.push('/products');
        }
      } else {
        setMessage(`خطا: ${data.message || 'مشکلی رخ داد'}`);
        setShowMessage(true);
      }
    } catch (err) {
      setMessage('خطا در ارتباط با سرور');
      setShowMessage(true);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !showMessage) {
    return (
      <AdminLayout>
        <div className="py-20 text-center text-xl font-semibold text-gray-700">
          در حال بارگذاری...
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6">
        <div className="w-full md:w-3/4">
          <ComponentCard title={productId ? 'ویرایش محصول' : 'افزودن محصول جدید'}>
            <Label>عنوان</Label>
            <InputField  onChange={e => setTitle(e.target.value)} />

            <Label className="mt-4">آدرس صفحه</Label>
            <InputField  onChange={e => setSlug(e.target.value)} />

            <Label className="mt-4">عنوان سئو</Label>
            <InputField  onChange={e => setSeoTitle(e.target.value)} />

            <Label className="mt-4">توضیحات سئو</Label>
            <InputField  onChange={e => setSeoDescription(e.target.value)} />

            <Label className="mt-6">قیمت پایه برای همه‌ی ترکیب‌ها</Label>
            <input
              type="number"
              className="border p-2 rounded w-40 mb-4"
              value={defaultPrice}
              onChange={(e) => {
                const newPrice = parseInt(e.target.value);
                if (!isNaN(newPrice)) {
                  setDefaultPrice(newPrice);
                  setVariants((prev) =>
                    prev.map((v) =>
                      v.price === defaultPrice ? { ...v, price: newPrice } : v
                    )
                  );
                }
              }}
              placeholder="مثلاً 100000"
            />

            <Label className="mt-6">افزودن مشخصه جدید</Label>
            <div className="flex gap-2 items-center mb-2">
              <input
                type="text"
                placeholder="نام مشخصه (مثال: رنگ)"
                className="border p-1 rounded flex-grow"
                value={newAttrName}
                onChange={e => setNewAttrName(e.target.value)}
              />
              <input
                type="text"
                placeholder="مقادیر (با کاما جدا کنید: قرمز,آبی)"
                className="border p-1 rounded flex-grow"
                value={newAttrValuesRaw}
                onChange={e => setNewAttrValuesRaw(e.target.value)}
              />
              <button
                type="button"
                onClick={handleAddAttribute}
                className="bg-blue-950 text-white px-3 py-1 rounded"
              >
                اضافه کن
              </button>
            </div>

            {attributes.length > 0 && (
              <div className="mb-4">
                <h3 className="font-semibold mb-2">مشخصات تعریف شده:</h3>
                <ul className="mb-2">
                  {attributes.map(attr => (
                    <li key={attr.name} className="flex items-center gap-2 mb-1">
                      <span className="font-semibold">{attr.name}:</span>{' '}
                      <span>{attr.values.join(', ')}</span>
                      <button
                        className="text-red-600 text-xs ml-4"
                        onClick={() => handleRemoveAttribute(attr.name)}
                        type="button"
                      >
                        حذف
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {variants.length > 0 && (
              <div className="mb-4">
                <h3 className="font-semibold mb-2">انواع ترکیبی محصولات (و قیمت):</h3>
                <ul className="space-y-2 max-h-64 overflow-auto border rounded p-2">
                  {variants.map((v, i) => (
                    <li
                      key={i}
                      className="flex flex-wrap items-center gap-4 justify-between bg-gray-50 p-2 rounded"
                    >
                      <div className="flex-1 min-w-0">
                        {v.attributes.map((a, idx) => (
                          <span
                            key={idx}
                            className="mr-2 bg-gray-100 p-1 rounded text-sm inline-block mb-1"
                          >
                            {a.name}: {a.value}
                          </span>
                        ))}
                      </div>
                      <label>قیمت</label>
                      <input
                        type="number"
                        className={`border p-1 rounded w-24 ${v.price === defaultPrice ? 'text-gray-500' : 'text-black'}`}
                        placeholder="قیمت"
                        value={v.price === 0 ? '' : v.price}
                        onChange={(e) => handleVariantPriceChange(i, e.target.value)}
                        min={0}
                      />
                      <label>موجودی</label>
                      <input
                        type="number"
                        className="border p-1 rounded w-20"
                        placeholder="موجودی"
                        value={v.stock ?? 0}
                        onChange={(e) => handleVariantStockChange(i, e.target.value)}
                        min={0}
                      />
                      <button
                        className="text-red-600 text-xs"
                        onClick={() => handleRemoveVariant(i)}
                        type="button"
                      >
                        حذف
                      </button>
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
                  }}
                  className="peer hidden"
                />
                <span className="w-5 h-5 flex justify-center items-center rounded-full border-2 border-gray-400 peer-checked:border-blue-600 peer-checked:bg-blue-600 transition-colors duration-200">
                  {postStatus === 'draft' && (
                    <span className="w-3 h-3 rounded-full bg-blue-600"></span>
                  )}
                </span>
                <span className="text-gray-700 text-base">پیش نویس</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="radio"
                  name="postStatus"
                  checked={postStatus === 'published'}
                  onChange={() => {
                    setPostStatus('published');
                  }}
                  className="peer hidden"
                />
                <span className="w-5 h-5 flex justify-center items-center rounded-full border-2 border-gray-400 peer-checked:border-blue-600 peer-checked:bg-blue-600 transition-colors duration-200">
                  {postStatus === 'published' && (
                    <span className="w-3 h-3 rounded-full bg-blue-600"></span>
                  )}
                </span>
                <span className="text-gray-700 text-base">منتشر شده</span>
              </label>
            </div>

            <button
              className="mt-6 px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-60"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? 'در حال بارگذاری...' : 'ذخیره'}
            </button>

            {message && (
              <MessageModal
                message={message}
                onClose={() => setShowMessage(false)}
              />
            )}
          </ComponentCard>
        </div>

        {/* بخش گالری تصاویر */}
        <div className="w-full md:w-1/4">
          <Label className=" mb-2 text-lg font-semibold text-gray-700">گالری تصاویر</Label>
          <div className="overflow-y-auto max-h-[320px] grid grid-cols-3 gap-3 p-4 border border-gray-300 rounded-lg bg-white">
            {gallery.length === 0 && (
              <p className="col-span-3 text-center text-gray-400 text-sm">تصویری اضافه نشده</p>
            )}
            {gallery.map((img) => (
              <div
                key={img.id}
                className="relative rounded overflow-hidden cursor-pointer border border-gray-200"
              >
                <img
                  src={img.url}
                  alt="تصویر محصول"
                  className="w-full h-24 object-cover"
                />
                <button
                  onClick={() => setGallery(gallery.filter((g) => g.id !== img.id))}
                  className="absolute top-1 right-1 bg-red-600 rounded-full w-6 h-6 text-white flex justify-center items-center text-xs"
                  type="button"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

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
      <button
    type="button"
    onClick={() => setIsModalOpen(true)}
    className="mt-3 bg-gray-200 text-sm px-4 py-2 rounded hover:bg-gray-300 w-full"
  >
    انتخاب تصویر
  </button>

        </div>
        
      </div>
    </AdminLayout>
  );
}
