import React, { useEffect, useState } from 'react'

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
    const [isSlider, setIsSlider] = useState(false);
    const [isFeature, setIsFeature] = useState(false);
    const [isImportant, setIsImportant] = useState(false);
    const [isDeleted, setIsDeleted] = useState(false);
    const [status, setStatus] = useState<string | null>(null);
    const [categoryId,setCategoryId]=useState('');
    const [categories, setCategory] = useState<Category[]>([]);


    interface Category {
        id: string;
        title: string;
    }
    const fetchCats = () => {
        fetch('http://localhost:3000/api/graphql', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `
              query GetCategories {
                categories {
                  id
                  title
                }
              }
            `,
          }),
        })
          .then((res) => res.json())
          .then((data) => setCategory(data.data.categories))
          .catch((err) => console.error('Error loading posts:', err))
      }
    useEffect(() => {
        fetchCats()
    }, [])
    const handleSubmit = async (e: any) => {
        e.preventDefault();
        const mutation = `
        mutation CreatePost {
          createPost(
            data: {  
              title: "${title}",
              slug: "${slug}",
              seoTitle: "${seoTitle}",
              description: "${description}",
              seoDescription: "${seoDescription}",
              imageUrl: "${imageUrl}",
              imageAlt: "${imageAlt}",
              canonical: "${canonical}",
              content: ${JSON.stringify(content)},
              isSlider: ${isSlider},
              isFeature: ${isFeature},
              isImportant: ${isImportant},
              isDeleted: ${isDeleted},
              category: {
                connect: { id: "${categoryId}" }  # اتصال به دسته‌بندی با استفاده از شناسه
              }
            }
          ) {
            id
            title
            category {
              id
              title
            }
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
            setStatus('✅ پست با موفقیت ایجاد شد!');
        } else {
            setStatus('❌ خطا در ایجاد پست');
            console.error(json.errors);
        }
    };

    return (
        <AdminLayout>
            <div className="flex flex-col md:flex-row gap-6">
                <div className="w-full md:w-3/4">
                    <ComponentCard title="افزودن پست جدید">
                        <div className="space-y-6">
                            <div>
                                <Label>عنوان</Label>
                                <Input name="title" onChange={(e) => setTitle(e.target.value)} type="text" placeholder="عنوان" />
                            </div>
                            <div>
                                <Label>آدرس صفحه</Label>
                                <Input name="slug" onChange={(e) => setSlug(e.target.value)} type="text" placeholder="آدرس صفحه" />
                            </div>
                            <div>
                                <Label>عنوان سئو</Label>
                                <Input type="text" onChange={(e) => setSeoTitle(e.target.value)} placeholder="عنوان سئو" />
                            </div>
                            <div>
                                <Label>کنونیکال آدرس</Label>
                                <Input type="text" onChange={(e) => setCanonical(e.target.value)} placeholder="کنونیکال آدرس" />
                            </div>
                            <div>
                                <Label>توضیحات</Label>
                                <textarea
                                    placeholder="توضیحات پست"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    className="w-full mt-1 p-2 rounded-md border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                ></textarea>
                            </div>
                            <div>
                                <Label>توضیحات سئو</Label>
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
                                        <label className="block font-medium mb-1">محتوا</label>
                                        <TiptapEditor value={content} onChange={setContent} />
                                    </div>
                                </Label>
                            </div>
                            <Label>
                                <div className="mt-6 flex flex-wrap gap-6 items-center justify-between">
                                    <div className="flex flex-col gap-4 ">
                                        {[
                                            { label: 'اسلایدر', checked: isSlider, setter: setIsSlider },
                                            { label: 'ویژه', checked: isFeature, setter: setIsFeature },
                                            { label: 'مهم', checked: isImportant, setter: setIsImportant },
                                            { label: 'حذف‌ شده', checked: isDeleted, setter: setIsDeleted }
                                        ].map(({ label, checked, setter }) => (
                                            <label key={label} className="flex items-center gap-3 cursor-pointer select-none">
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={e => setter(e.target.checked)}
                                                    className="peer hidden"
                                                />
                                                <span className="w-5 h-5 flex justify-center items-center rounded-md border-2 border-gray-400
                            peer-checked:border-blue-600 peer-checked:bg-blue-600 transition-colors duration-200">
                                                    <svg
                                                        className="w-4 h-4 text-white opacity-0 peer-checked:opacity-100 transition-opacity duration-200"
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        fill="none"
                                                        viewBox="0 0 24 24"
                                                        stroke="currentColor"
                                                        strokeWidth={3}
                                                    >
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </span>
                                                <span className="text-gray-700 font-medium">{label}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                                <Label className='flex flex-col items-center mt-6'>
                                    <div className="flex justify-center items-center">
                                        <button type="button"
                                            onClick={handleSubmit} className="px-5 py-3 text-base font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800">ذخیره پست</button>
                                    </div>
                                    {status && <p className="mt-4 text-sm text-green-600">{status}</p>}
                                </Label>
                            </Label>
                        </div>
                    </ComponentCard>
                </div>
                <div className="w-full md:w-1/4">
                    <ComponentCard title="تصویر شاخص">
                        <div className="space-y-4">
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
                            <Label className='mt-4'>Image ALT</Label>
                            <input type="text" onChange={(e) => setImageAlt(e.target.value)} placeholder='image alt'
                                className="w-full p-2 rounded-md border border-gray-300" />
                        </div>
                        <div className="p-4 border rounded mt-12">
                            <label className="block mb-2 font-semibold">کتگوری </label>
                            <label className="block mt-4 text-sm font-medium text-gray-700">دسته‌ بندی</label>
                            <select
                                className="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
                                defaultValue=""
                                onChange={(e) => setCategoryId(e.target.value)}
                            >
                                <option value="">انتخاب دسته‌ بندی</option>
                                {categories.map((category: { id: string; title: string }) => (
                                    <option key={category.id} value={category.id}>
                                        {category.title}
                                    </option>
                                ))}
                            </select>
                            <label className="block mt-4 text-sm font-medium text-gray-700">زبان </label>
                            <select className="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm">
                                <option value="">فارسی</option>
                            </select>
                            <label className="block mt-4 text-sm font-medium text-gray-700">Subcategory</label>
                            <select className="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm">
                                <option >select a category</option>
                            </select>
                        </div>


                    </ComponentCard>
                </div>
            </div>

        </AdminLayout>
    );
}
