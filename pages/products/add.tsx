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
  const [uploadedImages, setUploadedImages] = useState<{ url: string, fileName: string }[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedImages, setSelectedImages] = useState<{ id: string; url: string }[]>([]);
  const [showMessage, setShowMessage] = useState(false);
  const [postStatus, setPostStatus] = useState('draft');
  const [publishDate, setPublishDate] = useState<Date | null>(null);




  // Generate slug from title
  useEffect(() => {
    const s = title
      .toLowerCase()
      .replace(/[^a-z0-9؀-ۿ]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    setSlug(s);
  }, [title]);


  // Utility: Cartesian product of attribute values to generate variants
  function generateVariants(attrs: Attribute[]): Variant[] {
    if (attrs.length === 0) return [];

    // recursive helper to generate combinations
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
    setGallery((prev) => prev.filter(img => img.id !== idToDelete));
    if (image?.id === idToDelete) {
      setImage(null);
    }
    setSelectedImages((prev) => prev.filter(img => img.id !== idToDelete));
  };
  // Handle adding new attribute
  const [newAttrName, setNewAttrName] = useState('');
  const [newAttrValuesRaw, setNewAttrValuesRaw] = useState(''); // comma-separated

  const handleAddAttribute = () => {
    const name = newAttrName.trim();
    if (!name) return;

    // Parse values from textarea or input (comma separated)
    const values = newAttrValuesRaw
      .split(',')
      .map(v => v.trim())
      .filter(v => v !== '');

    if (values.length === 0) return;

    // Avoid duplicate attribute names
    if (attributes.some(attr => attr.name.toLowerCase() === name.toLowerCase())) {
      alert('Attribute name already exists');
      return;
    }

    const newAttributes = [...attributes, { name, values }];
    setAttributes(newAttributes);

    // Generate variants
    const newVariants = generateVariants(newAttributes);

    // Try to keep old prices if possible
    const mergedVariants = newVariants.map((nv) => {
      const found = variants.find((v) =>
        v.attributes.length === nv.attributes.length &&
        v.attributes.every((a, i) => a.name === nv.attributes[i].name && a.value === nv.attributes[i].value)
      );
      return found ? { ...nv, price: found.price } : nv;
    });

    setVariants(mergedVariants);

    // Clear inputs
    setNewAttrName('');
    setNewAttrValuesRaw('');
  };

  // Handle variant price change
  const handleVariantPriceChange = (index: number, priceStr: string) => {
    const price = parseInt(priceStr);
    if (isNaN(price) || price < 0) return;
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, price } : v))
    );
  };
  const handleVariantStockChange = (index: number, stockStr: string) => {
    const stock = parseInt(stockStr);
    if (isNaN(stock) || stock < 0) return;
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, stock } : v))
    );
  };

  // Remove attribute and regenerate variants
  const handleRemoveAttribute = (attrName: string) => {
    const filteredAttrs = attributes.filter(a => a.name !== attrName);
    setAttributes(filteredAttrs);

    const newVariants = generateVariants(filteredAttrs);

    // Merge prices from old variants
    const mergedVariants = newVariants.map((nv) => {
      const found = variants.find((v) =>
        v.attributes.length === nv.attributes.length &&
        v.attributes.every((a, i) => a.name === nv.attributes[i].name && a.value === nv.attributes[i].value)
      );
      return found ? { ...nv, price: found.price } : nv;
    });

    setVariants(mergedVariants);
  };

  // Remove variant manually (optional)
  const handleRemoveVariant = (index: number) => {
    setVariants(prev => prev.filter((_, i) => i !== index));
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
    if (variants.some(v => v.price <= 0)) {
      setMessage('Please set price for all variants');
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
          description,
          status,
          imageUrl: image?.url || '',         // extract url only
          galleryUrls: gallery.map(img => img.url), // extract URLs from gallery
          attributes,
          variants,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage('مصحول جدید اضافه شد');
        setShowMessage(true);
        // Reset form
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
            <InputField defaultValue={title} onChange={e => setTitle(e.target.value)} />

            <Label className="mt-4">آدرس صفحه</Label>
            <InputField defaultValue={slug} onChange={e => setSlug(e.target.value)} />

            <Label className="mt-4">عنوان سئو</Label>
            <InputField defaultValue={seoTitle} onChange={e => setSeoTitle(e.target.value)} />

            <Label className="mt-4">توضیحات سئو</Label>
            <InputField defaultValue={seoDescription} onChange={e => setSeoDescription(e.target.value)} />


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
                        className={`border p-1 rounded w-24 ${v.price === defaultPrice ? 'text-gray-500' : 'text-black'
                          }`}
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
            <div className="flex items-center gap-4">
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
                    setPublishDate(null);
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
              {loading ? 'بارگزاری...' : 'ذخیره'}
            </button>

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
                    message={message}
                    onClose={() => {
                      setShowMessage(false);
                    }}
                  />
                )}
              </div>
            </div>
          </ComponentCard>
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




      </div>
    </AdminLayout>
  );
}
