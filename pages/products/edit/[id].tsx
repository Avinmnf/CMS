import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import AdminLayout from '@/layout/AdminLayout';
import TiptapEditor from '@/components/form/editor';
import Label from '@/components/form/Label';
import ImageSelector from '@/components/uppy/imageselector';

type Variant = {
  attributeValueIds: string[];
  price: number;
  stock: number;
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

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [status, setStatus] = useState<'draft' | 'published' | 'scheduled'>('draft');

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedAttrValues, setSelectedAttrValues] = useState<Record<string, Set<string>>>({});
  const [variants, setVariants] = useState<Variant[]>([]);

  const [imageUrl, setImageUrl] = useState<string>('');
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string>('');
  const [selectedImages, setSelectedImages] = useState<{ id: string; url: string }[]>([]);
  const [selectingGallery, setSelectingGallery] = useState(false);
  type SelectedImage = { id: string; url: string };
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const selectedCategory = categories.find(cat => cat.id === selectedCategoryId);

  useEffect(() => {
    fetch('/api/product-test/categories')
      .then(res => res.json())
      .then(data => setCategories(data.categories ?? []));
  }, []);
 
  useEffect(() => {
    fetch('/api/folders')
      .then(res => res.json())
      .then(data => {
        setFolders(data.folders ?? []);
        setSelectedFolder(data.folders?.[0] ?? '');
      });
  }, []);


  useEffect(() => {
    if (!productId) return;

    async function fetchProduct() {
      const res = await fetch('/api/product-test/products');
      const json = await res.json();
      const product = json.products.find((p: any) => p.id === productId);

      if (!product) {
        setMessage('❌ محصول پیدا نشد');
        return;
      }

      setTitle(product.title);
      setSlug(product.slug);
      setDescription(product.description || '');
      setContent(product.content || '');
      setSeoTitle(product.seoTitle || '');
      setSeoDescription(product.seoDescription || '');
      setStatus(product.status || 'draft');
      setImageUrl(product.imageUrl || '');
      setGalleryUrls(product.galleryUrls || []);
      setSelectedCategoryId(product.category?.id || '');

      const attrMap: Record<string, Set<string>> = {};
      product.variants?.forEach((variant: any) => {
        variant.attributeValues.forEach((av: any) => {
          if (!attrMap[av.attribute.id]) attrMap[av.attribute.id] = new Set();
          attrMap[av.attribute.id].add(av.id);
        });
      });
      setSelectedAttrValues(attrMap);

      const restoredVariants = product.variants.map((variant: any) => ({
        attributeValueIds: variant.attributeValues.map((av: any) => av.id),
        price: variant.price,
        stock: variant.stock,
      }));
      setVariants(restoredVariants);
    }

    fetchProduct();
  }, [productId]);

  useEffect(() => {
    if (!selectedCategoryId) return setVariants([]);

    const attrValuesArrays = Object.values(selectedAttrValues).map(set => Array.from(set));
    const activeValues = attrValuesArrays.filter(arr => arr.length > 0);

    if (activeValues.length === 0) {
      setVariants([]);
      return;
    }

    const combos = cartesian(activeValues);
    const newVariants: Variant[] = combos.map(combo => {
      const existing = variants.find(v => v.attributeValueIds.join(',') === combo.join(','));
      return {
        attributeValueIds: combo,
        price: existing?.price || 0,
        stock: existing?.stock || 0,
      };
    });
    setVariants(newVariants);
  }, [selectedAttrValues, selectedCategoryId]);

  function cartesian(arrays: string[][]): string[][] {
    return arrays.reduce((a, b) => a.flatMap(d => b.map(e => [...d, e])), [[]] as string[][]);
  }

  function toggleAttrValue(attrId: string, valId: string) {
    setSelectedAttrValues(prev => {
      const prevSet = prev[attrId] ?? new Set();
      const newSet = new Set(prevSet);
      if (newSet.has(valId)) newSet.delete(valId);
      else newSet.add(valId);
      return { ...prev, [attrId]: newSet };
    });
  }

  function updateVariantField(index: number, field: 'price' | 'stock', value: string) {
    setVariants(prev => {
      const updated = [...prev];
      updated[index][field] = value === '' ? 0 : Number(value);
      return updated;
    });
  }
    function handleConfirm(selected: SelectedImage[]) {
    if (selectingGallery) {
      // For gallery: update galleryUrls with selected urls
      const uniqueUrls = Array.from(new Set(selected.map(img => img.url)));
      setGalleryUrls(uniqueUrls);
    } else {
      // For main image: just pick first
      if (selected.length > 0) setImageUrl(selected[0].url);
    }
    setIsModalOpen(false);
  }

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setLoading(true);
  setMessage('');

  try {
    const response = await fetch('/api/product-test/products', {
      method: 'PUT', // ← ویرایش با PUT
      headers: { 'Content-Type': 'application/json' },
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
          categoryId: selectedCategoryId,
          imageUrl,
          galleryUrls,
          variants,
          initialStocks: variants.map(v => v.stock), // ← ارسال موجودی اولیه
        },
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      setMessage('خطا: ' + (result.error || 'نا مشخص'));
    } else {
      setMessage('✅ محصول با موفقیت به‌ روز رسانی شد!');
      setTimeout(() => router.push('/products'), 1500);
    }
  } catch (error) {
    setMessage('❌ خطا در ارتباط با سرور');
    console.error(error);
  } finally {
    setLoading(false);
  }
};


  return (
    <AdminLayout>
      <form onSubmit={handleSubmit} className="flex flex-col lg:flex-row gap-6 p-6">
        <div className="w-full lg:w-2/3 bg-white p-6 rounded-xl border space-y-6">
          <h2 className="text-2xl font-bold">ویرایش محصول</h2>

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

          <Label>دسته‌بندی</Label>
          <select
            className="border border-gray-300 rounded-md px-3 py-2 w-full max-w-xs focus:outline-none focus:ring-1 ring-blue-300"
            value={selectedCategoryId}
            onChange={e => setSelectedCategoryId(e.target.value)}
          >
            <option value="">-- انتخاب --</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.title}</option>
            ))}
          </select>

          {selectedCategory && selectedCategory.attributes.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xl font-semibold mb-4">ویژگی‌ها</h2>
              {selectedCategory.attributes.map(attr => (
                <div key={attr.id} className="mb-4">
                  <p className="font-medium mb-2">{attr.name}</p>
                  {attr.values.map(val => (
                    <label key={val.id} className="mr-4 inline-flex items-center">
                      <input
                        type="checkbox"
                        checked={selectedAttrValues[attr.id]?.has(val.id) || false}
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
                    <th className="border border-gray-300 px-4 py-2 text-center">شناسه</th>
                    <th className="border border-gray-300 px-4 py-2 text-center">قیمت</th>
                    <th className="border border-gray-300 px-4 py-2 text-center">موجودی</th>
                  </tr>
                </thead>
                <tbody>
                  {variants.map((v, i) => {
                    const labels = v.attributeValueIds.map(valId => {
                      for (const attr of selectedCategory?.attributes || []) {
                        const val = attr.values.find(v => v.id === valId);
                        if (val) return `${attr.name}: ${val.value}`;
                      }
                      return '';
                    });
                    return (
                      <tr key={i} className="even:bg-gray-50">
                        <td className="border border-gray-300 px-4 py-2">{labels.join(', ')}</td>
                        <td className="border border-gray-300 px-4 py-2">
                          <input
                            type="number"
                            value={v.price}
                            onChange={e => updateVariantField(i, 'price', e.target.value)}
                            className="w-full border border-gray-300 rounded-md px-2 py-1 focus:outline-none"
                          />
                        </td>
                        <td className="border border-gray-300 px-4 py-2">
                          <input
                            type="number"
                            value={v.stock}
                            onChange={e => updateVariantField(i, 'stock', e.target.value)}
                            className="w-full border border-gray-300 rounded-md px-2 py-1 focus:outline-none"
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

          <div className="text-center">
            <button type="submit" className="bg-green-700 hover:bg-green-800 text-white px-6 py-3 rounded" disabled={loading}>
              {loading ? 'در حال ذخیره…' : 'ذخیره محصول'}
            </button>
          </div>

          {message && <p className="text-center text-red-600">{message}</p>}
        </div>
<div className="w-full lg:w-1/3 bg-gray-50 p-4 rounded-xl border space-y-6">
  {/* تصویر شاخص */}


  {/* گالری تصاویر */}
  <div className="border p-2 py-4 rounded-xl">
    <h3 className="mb-2 text-lg font-semibold text-gray-700">گالری تصاویر</h3>

    <div
      className={`w-full min-h-[160px] border-2 rounded-lg flex flex-col justify-center text-gray-500
      ${galleryUrls.length > 0
        ? 'border-gray-300'
        : 'border-dashed border-gray-300 hover:bg-gray-50 cursor-pointer'
      }`}
    >
      <div className="overflow-y-auto max-h-[320px] grid grid-cols-3 gap-3 p-2 rounded-lg">
        {galleryUrls.length === 0 && (
          <p className="text-gray-400 italic text-sm col-span-3 text-center">
            تصویری در گالری موجود نیست.
          </p>
        )}
        {galleryUrls.map((url) => {
          const isSelected = url === imageUrl;
          return (
            <button
              key={url}
              type="button"
              onClick={() => setImageUrl(url)}
              className={`group relative w-full aspect-square rounded-md overflow-hidden border transition-all duration-200
              ${isSelected ? 'border-blue-500 scale-[1.02] shadow-md' : 'border-gray-200 hover:border-gray-400'}
            `}
              aria-label={isSelected ? "تصویر شاخص" : "انتخاب تصویر شاخص"}
            >
              <img
                src={url}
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
                  setGalleryUrls((prev) => prev.filter(gUrl => gUrl !== url));
                  if (imageUrl === url) setImageUrl(''); // Clear main image if removed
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
        setSelectedImages(galleryUrls.map(url => ({ id: url, url })));
        setIsModalOpen(true);
      }}
      className="mt-3 bg-gray-200 text-sm px-4 py-2 rounded hover:bg-gray-300 w-full"
    >
      انتخاب گالری
    </button>
  </div>
</div>

      </form>
     {isModalOpen && (
          <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4">
            <div className="bg-white p-4 rounded-2xl shadow-xl w-full max-w-6xl h-[90vh] overflow-hidden relative flex flex-col">
              <div className="flex-shrink-0 flex justify-between items-center p-2 border-b">
                <h3 className="text-lg font-semibold">
                  {selectingGallery ? 'انتخاب تصاویر گالری' : 'انتخاب تصویر شاخص'}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="text-red-600 hover:bg-red-100 p-2 rounded-full">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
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
