import { useState } from 'react';

import AdminLayout from "../../layout/AdminLayout";
import TiptapEditor from '../../components/form/editor';
import ComponentCard from '../../components/common/ComponentCard';
import Label from '../../components/form/Label';
import Input from '../../components/form/input/InputField';

export default function AddPost() {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      console.log("Selected file:", file.name);
    }
  };
  const [seoTitle, setSeoTitle] = useState('');
  const [description, setDescription] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [canonical, setCanonical] = useState('');
  const [content, setContent] = useState('');
  const [isDeleted, setIsDeleted] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const [categories, setCategory] = useState<Category[]>([]);


  interface Category {
    id: string;
    name: string;
    description?: string;
    isActive: boolean;
  }


  const handleSubmit = async (e: any) => {
    e.preventDefault();

    const mutation = `
        mutation CreateCategory {
          createCategory(data: {  
            title: "${title}",
            slug: "${slug}",
            seoTitle: "${seoTitle}",
            description:"${description}",
            seoDescription: "${seoDescription}",
            imageUrl: "${imageUrl}",
            imageAlt: "${imageAlt}",
            canonical: "${canonical}",
            content: ${JSON.stringify(content)},
            isDeleted: ${isDeleted}
          }) {
            id
            title
          }
        }
    `;

    const res = await fetch('http://localhost:3000/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: mutation }),
    });

    const json = await res.json();
    if (json.data?.createPost) {
      setStatus('✅ دسته بندی با موفقیت ایجاد شد!');
    } else {
      setStatus('❌ خطا در ایجاد پست');
      console.error(json.errors);
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6">
        <div className="w-full md:w-3/4">
          <ComponentCard title="">
            <label className='block  text-xl font-semibold'>افزودن پست جدید</label>
            <div className="space-y-6">
              <div>
                <Label className='text-l font-semibold'>عنوان</Label>
                <Input name="title" onChange={(e) => setTitle(e.target.value)} type="text" placeholder="عنوان"  />
              </div>
              <div>
                <Label className='text-l font-semibold'>آدرس صفحه</Label>
                <Input name="slug" onChange={(e) => setSlug(e.target.value)} type="text" placeholder="آدرس صفحه" />
              </div>
              <div>
                <Label className='text-l font-semibold'>عنوان سئو</Label>
                <Input type="text" onChange={(e) => setSeoTitle(e.target.value)} placeholder="عنوان سئو" />
              </div>
              <div>
                <Label className='text-l font-semibold'>کنونیکال آدرس</Label>
                <Input type="text" onChange={(e) => setCanonical(e.target.value)} placeholder="کنونیکال آدرس" />
              </div>
              <div>
                <Label className='text-l font-semibold'> توضیحات پست</Label>
                <textarea
                  placeholder="توضیحات پست"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full mt-1 p-2 rounded-md border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                ></textarea>
              </div>
              <div>
                <Label className='text-l font-semibold'>توضیحات سئو</Label>
                <textarea
                  placeholder="توضیحات سئو"
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  className="w-full mt-1 p-2 rounded-md border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                ></textarea>
              </div>
              <div>
                <Label>
                  <div className="mt-4">
                    <label className="block  mb-1 text-xl font-semibold">محتوا</label>
                    <TiptapEditor value={content} onChange={setContent} />
                  </div>
                </Label>
              </div>
              <Label className='flex flex-col items-center mt-6'>
                <div className="flex justify-center items-center">
                  <button type="button"
                    onClick={handleSubmit} className="px-5 py-3 text-base font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800">ذخیره پست</button>
                </div>
                {status && <p className="mt-4 text-sm text-green-600">{status}</p>}
              </Label>
            </div>
          </ComponentCard>
        </div>
        <div className="w-full md:w-1/4">
          <ComponentCard title="">
            <label className="block mb-2 font-semibold">تصویر شاخص</label>
            <div className="space-y-4 ">
              <div style={{ marginBottom: '1rem' }}>
                <label></label>
                <input
                  id="thumbnailUpload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const formData = new FormData();
                    formData.append('image', file);
                    const res = await fetch('/api/upload', {
                      method: 'POST',
                      body: formData,
                    });
                    const data = await res.json();
                    setImageUrl(data.url);
                  }}
                />
                {imageUrl && (
                  <div className="relative mt-3">
                    <img
                      src={imageUrl}
                      alt="پیش‌ نمایش"
                      className="rounded-md w-full"
                    />
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="absolute top-1 right-1 bg-red-600 text-white w-5 h-5 text-sm font-bold flex items-center justify-center hover:bg-red-700 shadow"
                      title="حذف تصویر"
                    >
                      &times;
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => document.getElementById('thumbnailUpload')?.click()}
                  className="w-full py-2 mt-4 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  انتخاب تصویر
                </button>
              </div>
            </div>
            <div>
              <Label className='mt-4 text-l font-semibold'>توضیحات عکس</Label>
              <input type="text" onChange={(e) => setImageAlt(e.target.value)} placeholder='توضیحات عکس'
                className="w-full p-2 text-sm rounded-md border border-gray-300" />
            </div>
            <div className="p-4 border rounded mt-12">
              <label className="block mb-1 text-l mt-1 text-gray-800">زبان </label>
              <select className="w-full border mt-2 border-gray-300 rounded-md text-sm p-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">فارسی</option>
              </select>
            </div>
          </ComponentCard>
        </div>
      </div>
    </AdminLayout>
  );
}
