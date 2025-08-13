// ⬅️ This part is unchanged
import React, { useEffect, useState } from 'react'
import AdminLayout from "../../layout/AdminLayout";
import TiptapEditor from '../../components/form/editor';
import ComponentCard from '../../components/common/ComponentCard';
import Label from '../../components/form/Label';
import Input from '../../components/form/input/InputField';
import { Calendar } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import TimePicker from "react-multi-date-picker/plugins/time_picker";
import ImageSelector from '@/components/uppy/imageselector';
import Image from 'next/image';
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
    const [categoryId, setCategoryId] = useState('');
    const [categories, setCategory] = useState<Category[]>([]);
    const [postStatus, setPostStatus] = useState('draft');
    const [tags, setTags] = useState<string[]>([]);
    const [tagInput, setTagInput] = useState('');
    const [publishDate, setPublishDate] = useState<Date | null>(null);
    const [showCalendar, setShowCalendar] = useState(false);
    const [tempDate, setTempDate] = useState<Date | null>(publishDate);
    const [selectedFolder, setSelectedFolder] = useState('') // default
    const [uploadedImages, setUploadedImages] = useState<{ url: string, fileName: string }[]>([])
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [folders, setFolders] = useState<string[]>([])
    type SelectedImage = { id: string; url: string };
    const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);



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


    const handleAddTag = () => {
        const newTag = tagInput.trim();
        if (newTag && !tags.includes(newTag)) {
            setTags([...tags, newTag]);
        }
        setTagInput('');
    };

    useEffect(() => {
        fetchCats()
    }, [])
    const handleConfirm = () => {
        if (tempDate && !isPastDate(tempDate)) {
            setPublishDate(tempDate);
            setPostStatus('scheduled');
        }
        setShowCalendar(false);
    };
    const isPastDate = (date: Date) => {
        const now = new Date();
        now.setHours(0, 0, 0, 0); // Remove time part for comparison
        return date < now;
    };
    const handleSubmit = async () => {
        try {
            // 1. گرفتن همه‌ی تگ‌های موجود
            const allTagsQuery = `
              query {
                tags {
                  id
                  name
                }
              }
            `;
            const allTagsRes = await fetch('http://localhost:3000/api/graphql', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query: allTagsQuery }),
            });
            const allTagsJson = await allTagsRes.json();
            const existingTags = allTagsJson.data.tags;

            // 2. جدا کردن تگ‌های جدید و قدیمی
            const tagIdsToConnect: string[] = [];
            const newTags: string[] = [];

            tags.forEach((tagName) => {
                const existing = existingTags.find((t: any) => t.name === tagName);
                if (existing) {
                    tagIdsToConnect.push(existing.id);
                } else {
                    newTags.push(tagName);
                }
            });
            let newTagIds: string[] = [];
            if (newTags.length > 0) {
                const createTagsMutation = `
                mutation {
                  ${newTags.map((tag, index) => `
                    createTag${index}: createTag(data: { name: "${tag}" }) {
                      id
                    }
                  `).join('\n')}
                }
              `;
                const createTagsRes = await fetch('http://localhost:3000/api/graphql', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ query: createTagsMutation }),
                });

                const createTagsJson = await createTagsRes.json();
                if (createTagsJson.errors) {
                    console.error('Error creating tags:', createTagsJson.errors);
                    setStatus('❌ خطا در ایجاد تگ‌های جدید');
                    return;
                }

                newTagIds = Object.values(createTagsJson.data).map((tag: any) => tag.id);
            }

            const allTagIds = [...tagIdsToConnect, ...newTagIds];


            // 3. ایجاد پست با اتصال به تگ‌ها
            const escapedContent = content.replace(/"/g, '\\"');
            const escapedDescription = description.replace(/"/g, '\\"');
            const escapedSeoDescription = seoDescription.replace(/"/g, '\\"');

            const createPostMutation = `
                mutation {
                    createPost(
                        data: {
                            title: "${title}"
                            slug: "${slug}"
                            seoTitle: "${seoTitle}"
                            seoDescription: "${escapedSeoDescription}"
                            description: "${escapedDescription}"
                            canonical: "${canonical}"
                            imageUrl: "${imageUrl}"
                            imageAlt: "${imageAlt}"
                            content: "${escapedContent}"
                            isSlider: ${isSlider}
                            isFeature: ${isFeature}
                            isImportant: ${isImportant}
                            isDeleted: ${isDeleted}
                            status: "${publishDate ? 'scheduled' : postStatus}"
                            ${publishDate ? `publishDate: "${publishDate.toISOString()}"` : ''}
                            ${categoryId ? `category: { connect: { id: "${categoryId}" } }` : ''}
                            ${allTagIds.length > 0 ? `tags: { connect: [${allTagIds.map(id => `{ id: "${id}" }`).join(', ')}] }` : ''}
                        }
                    ) {
                        id
                    }
                }
            `;

            const postRes = await fetch('http://localhost:3000/api/graphql', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query: createPostMutation }),
            });

            const postJson = await postRes.json();
            if (postJson.data?.createPost) {
                setStatus('✅ پست با موفقیت ایجاد شد!');
            } else {
                setStatus('❌ خطا در ایجاد پست');
                console.error('GraphQL Errors:', postJson.errors);
            }
        } catch (error) {
            setStatus('❌ خطا در ارتباط با سرور');
            console.error('Network Error:', error);
        }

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
    return (
        <AdminLayout>
            <div className="flex flex-col md:flex-row gap-6">
                <div className="w-full md:w-3/4">
                    <ComponentCard title="افزودن پست جدید">
                        <div className="space-y-6 ">
                            {/* unchanged fields */}
                            <div>
                                <Label className='font-bold text-md'>عنوان</Label>
                                <Input name="title" onChange={(e) => setTitle(e.target.value)} type="text" placeholder="عنوان" />
                            </div>
                            <div>
                                <Label className='font-bold text-md'>آدرس صفحه</Label>
                                <Input name="slug" onChange={(e) => setSlug(e.target.value)} type="text" placeholder="آدرس صفحه" />
                            </div>
                            <div>
                                <Label className='font-bold text-md'>عنوان سئو</Label>
                                <Input type="text" onChange={(e) => setSeoTitle(e.target.value)} placeholder="عنوان سئو" />
                            </div>
                            <div>
                                <Label className='font-bold text-md'>کنونیکال آدرس</Label>
                                <Input type="text" onChange={(e) => setCanonical(e.target.value)} placeholder="کنونیکال آدرس" />
                            </div>
                            <div>
                                <Label className='font-bold text-md'>توضیحات</Label>
                                <textarea
                                    placeholder="توضیحات پست"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    className="w-full mt-1 p-2 rounded-md border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                ></textarea>
                            </div>
                            <div>
                                <Label className='font-bold text-md'>توضیحات سئو</Label>
                                <textarea
                                    placeholder="توضیحات سئو"
                                    value={seoDescription}
                                    onChange={(e) => setSeoDescription(e.target.value)}
                                    className="h-11 w-full rounded-lg border appearance-none px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                                ></textarea>
                            </div>
                            <div>

                                {/* switches */}
                                <Label className='p-10 mt-10 bg-gray-50 rounded-2xl'>
                                    <div className="flex flex-row justify-around w-full">
                                        {[
                                            { label: 'اسلایدر', checked: isSlider, setter: setIsSlider },
                                            { label: 'ویژه', checked: isFeature, setter: setIsFeature },
                                            { label: 'مهم', checked: isImportant, setter: setIsImportant },
                                            { label: 'حذف‌ شده', checked: isDeleted, setter: setIsDeleted }
                                        ].map(({ label, checked, setter }) => (
                                            <label key={label} className="flex items-center gap-3 cursor-pointer select-none">
                                                <input type="checkbox" checked={checked} onChange={e => setter(e.target.checked)} className="peer hidden" />
                                                <span className="w-5 h-5 flex justify-center items-center rounded-md border-2 border-gray-400 peer-checked:border-blue-600 peer-checked:bg-blue-600 transition-colors duration-200">
                                                    <svg className="w-4 h-4 text-white opacity-0 peer-checked:opacity-100 transition-opacity duration-200"
                                                        xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
                                                        stroke="currentColor" strokeWidth={3}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </span>
                                                <span className="text-gray-700 font-medium">{label}</span>
                                            </label>
                                        ))}
                                    </div>

                                </Label>
                                <Label>
                                    <div className="mt-6">
                                        <label className="block font-bold text-md mb-1">محتوا</label>
                                        <TiptapEditor value={content} onChange={setContent} />
                                    </div>
                                </Label>
                            </div>

                            <div className="mt-6">
                                <Label className="font-bold text-lg">تگ‌ها</Label>
                                <input
                                    type="text"
                                    value={tagInput}
                                    onChange={(e) => setTagInput(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ',') {
                                            e.preventDefault();
                                            handleAddTag();
                                        }
                                    }}
                                    placeholder="تگ را وارد کرده و Enter بزنید"
                                    className="w-full p-2 border-none rounded-md bg-gray-200 focus:outline-none focus:ring focus:ring-blue-200"
                                />
                            </div>
     
                                <div className="flex flex-wrap mt-2 gap-2">
                                {tags.map((tag, index) => (
                                    <span
                                        key={index}
                                        className="bg-blue-200  text-black px-2 py-2 rounded-xl text-sm font-semibold flex items-center gap-2"
                                    >
                                        {tag}
                                        <button
                                            type="button"
                                            onClick={() => setTags(tags.filter((_, i) => i !== index))}
                                            className="text-red-500 hover:text-red-700"
                                        >
                                            ×
                                        </button>
                                    </span>
                                ))}
                            </div>
                        </div>

                    </ComponentCard>
                </div>
                {/* Image + Category card — unchanged */}
                <div className="w-full md:w-1/4">
                    <div>
                        <div className="mb-6 border border-gray-200 p-5 rounded-2xl shadow">
                            <p className='font-semibold'>تصویر شاخص</p>

                            {imageUrl && (
                                <div className="relative mt-3">
                                    <Image src={imageUrl} alt="پیش‌ نمایش" width={320} height={340} className="rounded-md w-full" />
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
                                onClick={() => setIsModalOpen(true)}
                                className="w-full py-2 mt-4 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                            >
                                انتخاب یا آپلود تصویر
                            </button>

                            {isModalOpen && (
                                <div className="fixed inset-0 bg-black/50 z-50 flex justify-center items-center w-full">
                                    <div className="bg-white p-4 rounded-2xl shadow  w-8/12 h-8/12 overflow-hidden relative">
                                        <button
                                            onClick={() => setIsModalOpen(false)}
                                            className="absolute top-2 right-2 text-red-600 text-lg"
                                        >
                                            ✕
                                        </button>
                                        <ImageSelector
                                            folders={folders}
                                            selectedFolder={selectedFolder}
                                            setSelectedFolder={setSelectedFolder}
                                            selectedImages={selectedImages}
                                            setSelectedImages={setSelectedImages}
                                            setIsModalOpen={setIsModalOpen}
                                            multiple={false}
                                            onConfirm={(selected) => {
                                                if (selected.length > 0) setImageUrl(selected[0].url); // <-- note .url here
                                                setIsModalOpen(false);
                                            }}
                                        />

                                    </div>
                                </div>
                            )}

                            <div className="mt-4">
                                <label className='block mb-1'>توضیح تصویر</label>
                                <input
                                    type="text"
                                    value={imageAlt}
                                    onChange={(e) => setImageAlt(e.target.value)}
                                    className="w-full p-2 rounded-md border border-gray-300 text-sm"
                                />
                            </div>
                        </div>

                        <div className="p-4 border rounded-2xl border-gray-200 shadow mt-8">
                            <label className="block mb-2 font-semibold">کتگوری </label>
                            <label className="block mt-4 text-sm font-medium text-gray-700">دسته‌ بندی</label>
                            <select className="mt-1 block w-full rounded border-gray-300 border p-2 focus:border-blue-500 focus:ring-blue-500 text-sm bg-blue-100"
                                defaultValue="" onChange={(e) => setCategoryId(e.target.value)}>
                                <option className='h-12' value="">انتخاب دسته‌ بندی</option>
                                {categories.map((category: { id: string; title: string }) => (
                                    <option key={category.id} value={category.id}>
                                        {category.title}
                                    </option>
                                ))}
                            </select>
                            <label className="block mt-4 text-sm font-medium text-gray-700">زبان </label>
                            <select className="mt-1 block w-full rounded border-gray-300 border p-2 focus:border-blue-500 focus:ring-blue-500 text-sm bg-blue-100">
                                <option value="">فارسی</option>
                            </select>
                            <label className="block mt-4 text-sm font-medium text-gray-700">Subcategory</label>
                            <select className="mt-1 block w-full rounded border-gray-300 border p-2 focus:border-blue-500 focus:ring-blue-500 text-sm bg-blue-100">
                                <option>select a category</option>
                            </select>
                        </div>
                        {/* Post status (draft/published/scheduled) select */}
                        <div className="mt-6 border border-gray-200 p-5 rounded-2xl ">
                            <label className="block mb-2 font-semibold">زمان انتشار</label>

                            <>
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setShowCalendar(!showCalendar)}
                                        className="w-full p-2 border border-gray-300 rounded-md text-right"

                                    >
                                        {publishDate ?
                                            new Date(publishDate).toLocaleString('fa-IR') :
                                            'انتخاب تاریخ انتشار'}
                                    </button>
                                    {showCalendar && (
                                        <div className="absolute top-20 z-10 mt-1 rounded-b-md">
                                            <Calendar
                                                className='p-4'
                                                value={tempDate}
                                                onChange={(date: any) => setTempDate(date ? new Date(date) : null)}
                                                calendar={persian}
                                                locale={persian_fa}
                                                format="YYYY/MM/DD HH:mm"
                                                plugins={[<TimePicker position="bottom" />]}
                                                minDate={new Date()} // جلوگیری از تاریخ گذشته
                                            />
                                            <div className="flex border-t divide-x">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setPublishDate(null);
                                                        setShowCalendar(false);
                                                    }}
                                                    className="w-1/2 p-2 bg-stone-50 text-red-600 text-sm font-semibold rounded-b-md hover:bg-gray-100"
                                                >
                                                    حذف زمان‌بندی
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={handleConfirm}
                                                    className="w-1/2 p-2  text-green-600 text-sm bg-stone-50 font-semibold rounded-b-md hover:bg-gray-100"
                                                >
                                                    تأیید
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                {publishDate && (
                                    <p className="mt-2 text-sm text-gray-600">
                                        زمان انتشار: {new Date(publishDate).toLocaleString('fa-IR')}
                                    </p>
                                )}
                            </>
                        </div>

                        <div className='flex flex-col gap-4 mt-10 border border-gray-200 rounded-2xl p-5 shadow'>
                            <div className="flex items-center gap-4">
                                <label className="flex items-center gap-2 cursor-pointer select-none">
                                    <input
                                        type="radio"
                                        name="postStatus"
                                        checked={postStatus === 'draft'}
                                        onChange={() => {
                                            setPostStatus('draft');
                                            setPublishDate(null); // Clear publish date if switching to draft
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
                                            setPublishDate(null); // Clear publish date if switching to published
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

                            <div className="flex justify-end">
                                <button
                                    type="button"
                                    onClick={handleSubmit}
                                    className="px-5 py-3 text-base font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
                                >
                                    ذخیره پست
                                </button>
                            </div>
                            {status && <p className="mt-4 text-sm text-green-600 text-center">{status}</p>}
                        </div>


                    </div>
                </div>
            </div>
        </AdminLayout >
    );
}