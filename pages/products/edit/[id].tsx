import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import AdminLayout from '@/layout/AdminLayout';
import TiptapEditor from '@/components/form/editor';
import Label from '@/components/form/Label';
import ImageSelector from '@/components/uppy/imageselector';

type ImageType = {
  id: string;
  url: string;
};

type Variant = {
  id: string;
  name: string;
  sku: string;
  price: number;
  inventory: number;
};

export default function EditProductPage() {
  const router = useRouter();
  const { id: productId } = router.query;

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('DRAFT');
  const [image, setImage] = useState<ImageType | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [attributes, setAttributes] = useState<string[]>([]);
  const [attributeInput, setAttributeInput] = useState('');
  const [variants, setVariants] = useState<Variant[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!productId) return;

    const fetchProduct = async () => {
      const query = `
        query {
          product(where: { id: "${productId}" }) {
            id
            title
            slug
            variants
            seoTitle
            imageUrl
          }
        }
      `;

      try {
        const res = await fetch('http://localhost:3000/api/graphql', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query })
        });

        const result = await res.json();
        const p = result.data?.product;

        if (p) {
          setTitle(p.title);
          setSlug(p.slug);
          setSeoTitle(p.seoTitle || '');
          setSeoDescription(p.seoDescription || '');
          setDescription(p.description || '');
          setStatus(p.status || 'DRAFT');
          setImage(p.image || null);
          setAttributes(p.attributes || []);
          setVariants(p.variants || []);
        }
      } catch {
        setMessage('❌ خطا در دریافت اطلاعات محصول');
      }
    };

    fetchProduct();
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setMessage('❗ عنوان الزامی است');
      return;
    }

    const mutation = `
      mutation {
        updateProduct(
          where: { id: "${productId}" },
          data: {
            title: ${JSON.stringify(title)},
            slug: ${JSON.stringify(slug)},
            seoTitle: ${JSON.stringify(seoTitle)},
            seoDescription: ${JSON.stringify(seoDescription)},
            description: ${JSON.stringify(description)},
            status: ${JSON.stringify(status)},
            image: ${image ? `{ connect: { id: "${image.id}" } }` : 'null'},
            attributes: { set: ${JSON.stringify(attributes)} },
            variants: { set: ${JSON.stringify(variants)} }
          }
        ) {
          id
        }
      }
    `;
    setLoading(true);
    const res = await fetch('/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: mutation })
    });

    const json = await res.json();

    if (json.errors) {
      setMessage(`❌ خطا: ${json.errors[0].message}`);
    } else {
      setMessage('✅ محصول با موفقیت بروزرسانی شد');
      router.push('/products');
    }

    setLoading(false);
  };

  const addAttribute = () => {
    if (!attributeInput.trim()) return;
    setAttributes([...attributes, attributeInput.trim()]);
    setAttributeInput('');
  };
  return (
    <AdminLayout>
      <form onSubmit={handleSubmit} className="flex flex-col lg:flex-row gap-6 p-6">
        {/* فرم اصلی */}
        <div className="w-full lg:w-2/3 bg-white p-6 rounded-xl border space-y-6">
          <h2 className="text-2xl font-bold">ویرایش محصول</h2>

          <div>
            <Label>عنوان</Label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border p-2 rounded" />
          </div>

          <div>
            <Label>آدرس صفحه</Label>
            <input value={slug} onChange={(e) => setSlug(e.target.value)} className="w-full border p-2 rounded" />
          </div>

          <div>
            <Label>عنوان سئو</Label>
            <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className="w-full border p-2 rounded" />
          </div>

          <div>
            <Label>توضیحات سئو</Label>
            <textarea value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} className="w-full border p-2 rounded" />
          </div>

          <div>
            <Label>مشخصات محصول</Label>
            <div className="flex gap-2">
              <input
                value={attributeInput}
                onChange={(e) => setAttributeInput(e.target.value)}
                placeholder="مثلاً رنگ یا سایز"
                className="flex-1 border p-2 rounded"
              />
              <button
                onClick={addAttribute}
                type="button"
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
              >
                افزودن
              </button>
            </div>
            <ul className="list-disc pr-5 mt-2 text-sm text-gray-700">
              {attributes.map((attr, idx) => (
                <li key={idx}>{attr}</li>
              ))}
            </ul>
          </div>

          <div>
            <Label>توضیحات محصول</Label>
            <TiptapEditor value={description} onChange={setDescription} />
          </div>

          <div className="text-center">
            <button
              type="submit"
              className="bg-green-700 hover:bg-green-800 text-white px-6 py-3 rounded"
              disabled={loading}
            >
              {loading ? 'در حال ذخیره…' : 'ذخیره محصول'}
            </button>
          </div>

          {message && <p className="text-center text-red-600">{message}</p>}
        </div>

        {/* تصویر شاخص */}
        <div className="w-full lg:w-1/3 bg-gray-50 p-4 rounded-xl border h-fit">
          <h3 className="text-lg font-semibold mb-4">تصویر شاخص</h3>
          {image ? (
            <img src={image.url} alt="Selected" className="rounded-lg w-full mb-4" />
          ) : (
            <p className="text-gray-500 mb-4">تصویری انتخاب نشده است.</p>
          )}
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 py-2 rounded"
          >
            انتخاب تصویر
          </button>
        </div>
      </form>

      {/* مودال انتخاب تصویر */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
          <div className="bg-white p-6 rounded-xl w-3/4 h-4/5 overflow-auto relative">
            <button
              className="absolute top-2 right-4 text-red-500 text-2xl"
              onClick={() => setIsModalOpen(false)}
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
