import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import AdminLayout from '@/layout/AdminLayout';
import Label from '@/components/form/Label';
import TiptapEditor from '@/components/form/editor';
import ImageSelector from '@/components/uppy/imageselector';

type Attribute = {
  name: string;
  values: string[];
};

type ImageType = {
  id: string;
  url: string;
};

export default function EditProductCategory() {
  const router = useRouter();
  const { id: categoryId } = router.query;

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [image, setImage] = useState<ImageType | null>(null);
  const [attributes, setAttributes] = useState<Attribute[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  

  
  // 🟡 دریافت اطلاعات قبلی از GraphQL
  useEffect(() => {
    if (!router.isReady || !categoryId) return;

    const fetchCategory = async () => {
      const query = `
        query GetProductCategory {
          productCategory(where: { id: "${categoryId}" }) {
            id
            title
            slug
            description
            
            
           
          }
        }
      `;

      const res = await fetch('http://localhost:3000/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });

      const result = await res.json();
      const c = result.data?.productCategory;

      if (c) {
        setTitle(c.title);
        setSlug(c.slug);
        setDescription(c.description || '');
        setSeoTitle(c.seoTitle || '');
        setSeoDescription(c.seoDescription || '');
        setStatus(c.status || 'draft');
        setImage(c.image || null);
        setAttributes(c.attributes || []);
      } else {
        setMessage('❌ دسته‌بندی پیدا نشد');
      }
    };

    fetchCategory();
  }, [router.isReady, categoryId]);

  // 🟢 ذخیره‌سازی (update mutation)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const mutation = `
      mutation {
        updateProductCategory(
          where: { id: "${categoryId}" },
          data: {
            title: ${JSON.stringify(title)},
            slug: ${JSON.stringify(slug)},
            description: ${JSON.stringify(description)},
       
          }
        ) {
          id
        }
      }
    `;

    const res = await fetch('http://localhost:3000/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: mutation })
    });

    const result = await res.json();

    if (result.errors) {
      setMessage(`❌ خطا: ${result.errors[0].message}`);
    } else {
      setMessage('✅ دسته‌بندی با موفقیت بروزرسانی شد');
      router.push('/product-category');
    }

    setLoading(false);
  };

  return (
    <AdminLayout>
      <form onSubmit={handleSubmit} className="p-6 flex flex-col lg:flex-row gap-6">
       <div className="w-full lg:w-2/3 bg-white p-6 rounded-xl border space-y-6">
        <h2 className="text-xl font-bold">ویرایش دسته‌ بندی محصول</h2>

        <div>
          <Label>عنوان</Label>
          <input className="w-full border p-2 rounded" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div>
          <Label>Slug</Label>
          <input className="w-full border p-2 rounded" value={slug} onChange={(e) => setSlug(e.target.value)} />
        </div>

        <div>
          <Label>توضیحات سئو</Label>
          <textarea className="w-full border p-2 rounded" value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} />
        </div>

        <div>
          <Label>توضیحات</Label>
          <TiptapEditor value={description} onChange={setDescription} />
        </div>


        <button type="submit" className="bg-blue-700 text-white px-6 py-2 rounded" disabled={loading}>
          {loading ? 'در حال ذخیره...' : 'ذخیره'}
        </button>

        {message && <p className="text-center text-red-600">{message}</p>}
        </div>
        <div className="w-full lg:w-1/3 bg-gray-50 p-4 rounded-xl border h-fit">
            <h3 className="text-lg font-semibold mb-4">تصویر شاخص</h3>
          {image ? (
            <img
              src={image.url}
              alt="Selected"
              className="rounded-lg w-full mb-4 object-cover max-h-64"
            />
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
            <button className="absolute top-2 right-4 text-red-500 text-2xl" onClick={() => setIsModalOpen(false)}>
              ✕
            </button>
     
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
