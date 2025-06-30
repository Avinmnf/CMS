import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '../../../layout/AdminLayout'
import TiptapEditor from '../../../components/form/editor'
import Label from '@/components/form/Label'
import ComponentCard from '@/components/common/ComponentCard'
import MessageModal from '@/components/ui/MessageModal'
import { Calendar } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import TimePicker from "react-multi-date-picker/plugins/time_picker";
import ImageSelector from '@/components/uppy/imageselector'
export default function EditPost() {
  const router = useRouter()
  const postId = router.query.id as string

  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<string | null>(null)
  const [showMessage, setShowMessage] = useState(false);

  // Form states
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [seoTitle, setSeoTitle] = useState('')
  const [description, setDescription] = useState('')
  const [seoDescription, setSeoDescription] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [imageAlt, setImageAlt] = useState('')
  const [canonical, setCanonical] = useState('')
  const [content, setContent] = useState('')
  const [isSlider, setIsSlider] = useState(false)
  const [isFeature, setIsFeature] = useState(false)
  const [isImportant, setIsImportant] = useState(false)
  const [isDeleted, setIsDeleted] = useState(false)
  const [categories, setCategory] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  // Post status and scheduling
  const [postStatus, setPostStatus] = useState<'draft' | 'published' | 'scheduled'>('draft');
  const [publishDate, setPublishDate] = useState<any>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [tempDate, setTempDate] = useState<Date | null>(null);
  const [allowScheduling, setAllowScheduling] = useState(true);
  // Modal state to open/close ImageSelector
  const [isImageSelectorOpen, setIsImageSelectorOpen] = useState(false)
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

  useEffect(() => {
    if (!postId) return
    const fetchPost = async () => {
      const query = `
        query {
          post(where: { id: "${postId}" }) {
            title
            slug
            seoTitle
            description
            seoDescription
            imageUrl
            imageAlt
            canonical
            content
            status
            publishDate
            isSlider
            isFeature
            isImportant
            isDeleted
            category {
              id
            }
            tags {
              id
              name
            }
          }
        }
      `;

      const res = await fetch('http://localhost:3000/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      })

      const json = await res.json()
      const post = json.data?.post
      if (post) {
        setTitle(post.title)
        setSlug(post.slug)
        setSeoTitle(post.seoTitle)
        setDescription(post.description)
        setSeoDescription(post.seoDescription)
        setImageUrl(post.imageUrl)
        setImageAlt(post.imageAlt)
        setCanonical(post.canonical)
        setContent(post.content)
        setIsSlider(post.isSlider)
        setIsFeature(post.isFeature)
        setIsImportant(post.isImportant)
        setIsDeleted(post.isDeleted)
        setPostStatus(post.status) // Set the status directly
        setCategoryId(post.category?.id)
        setTags(post.tags.map((t: any) => t.name))
        setPublishDate(post.publishDate ? new Date(post.publishDate) : null)
        setAllowScheduling(post.status !== 'published')
        setLoading(false)
      } else {
        setStatus('❌ پست پیدا نشد')
        setLoading(false)
      }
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

    fetchPost()
    fetchCats()
  }, [postId])

  const handleAddTag = () => {
    const newTag = tagInput.trim();
    if (newTag && !tags.includes(newTag)) {
      setTags([...tags, newTag]);
    }
    setTagInput('');
  };

  const handleRemoveTag = (index: number) => {
    setTags(tags.filter((_, i) => i !== index));
  };

  const isPastDate = (date: Date) => {
    const now = new Date();
    now.setHours(0, 0, 0, 0); // Remove time part for comparison
    return date < now;
  };

  const handleConfirm = () => {
    if (tempDate && !isPastDate(tempDate)) {
      setPublishDate(tempDate);
      setPostStatus('scheduled');
    }
    setShowCalendar(false);
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();

    // Determine final status
    let statusValue = postStatus;
    if (postStatus !== 'published' && publishDate && !isPastDate(publishDate)) {
      statusValue = 'scheduled';
    }

    try {
      // 1. Get all existing tags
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

      // 2. Separate new and existing tags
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

      // 3. Create new tags if any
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

      // 4. Update the post
      const updatePostMutation = `
        mutation {
          updatePost(
            where: { id: "${postId}" },
            data: {
              title: "${title}",
              slug: "${slug}",
              seoTitle: "${seoTitle}",
              description: "${description}",
              seoDescription: "${seoDescription}",
              imageUrl: "${imageUrl}",
              imageAlt: "${imageAlt}",
              canonical: "${canonical}",
              content: """${content.replace(/"/g, '\\"')}""",
              isSlider: ${isSlider},
              isFeature: ${isFeature},
              isImportant: ${isImportant},
              isDeleted: ${isDeleted},
              status: "${statusValue}",
              ${publishDate ? `publishDate: "${new Date(publishDate).toISOString()}"` : 'publishDate: null'},
              category: { connect: { id: "${categoryId}" } },
              tags: {
                connect: [${allTagIds.map(id => `{ id: "${id}" }`).join(', ')}]
              }
            }
          ) {
            id
            title
            status
          }
        }
      `;

      const updateRes = await fetch('http://localhost:3000/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: updatePostMutation }),
      });

      const updateJson = await updateRes.json();
      if (updateJson.errors) {
        console.error('Update error:', updateJson.errors);
        setStatus('❌ خطا در بروزرسانی پست');
        setShowMessage(true);
      } else {
        setStatus('پست بروزرسانی شد!');
        setShowMessage(true);
        // Update local status to reflect the change
        setPostStatus(statusValue);
        if (statusValue === 'published') {
          setAllowScheduling(false);
        }
      }

    } catch (error) {
      console.error('Unexpected error:', error);
      setStatus('❌ خطای غیرمنتظره‌ای رخ داد');
    }
  };

  const handleOpenImageSelector = () => setIsImageSelectorOpen(true);
  const handleCloseImageSelector = () => setIsImageSelectorOpen(false);


  // ImageSelector will update imageUrl and imageAlt via props callbacks
  const handleImageSelect = (url: string, alt: string) => {
    setImageUrl(url);
    setImageAlt(alt);
    setIsImageSelectorOpen(false);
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

  if (loading) return <p style={{ textAlign: 'center', padding: 40 }}>در حال بارگذاری...</p>
  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6">
        <div className="w-full md:w-3/4">
          <ComponentCard title="ویرایش پست">
            <div>
              <Label className='font-bold text-md'>عنوان</Label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} required
                className="w-full mt-1 p-2 rounded-md border border-gray-300" />
            </div>
            <div>
              <Label className='font-bold text-md'>آدرس صفحه</Label>
              <input type="text" value={slug} onChange={e => setSlug(e.target.value)} required
                className="w-full mt-1 p-2 rounded-md border border-gray-300" placeholder="آدرس صفحه" />
            </div>
            <div>
              <Label className='font-bold text-md'>عنوان سئو</Label>
              <input type="text" value={seoTitle} onChange={e => setSeoTitle(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300" placeholder="عنوان سئو" />
            </div>
            <div>
              <Label className='font-bold text-md'>توضیحات</Label>
              <textarea value={description} onChange={e => setDescription(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300" placeholder="توضیحات پست" />
            </div>
            <div>
              <Label className='font-bold text-md'>توضیحات سئو</Label>
              <textarea value={seoDescription} onChange={e => setSeoDescription(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300" placeholder="توضیحات متا" />
            </div>
            {/* switches */}
            <Label className='p-10 mt-10 bg-gray-50 rounded-2xl'>
              <div className="flex flex-row gap-6 w-full">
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
            <div>
              <Label>محتوا</Label>
              <TiptapEditor value={content} onChange={setContent} />
            </div>
            <div className="mt-6">
              <Label className="font-bold text-md">تگ‌ها</Label>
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
                    onClick={() => handleRemoveTag(index)}
                    className="text-red-500 hover:text-red-700"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </ComponentCard>
        </div>

        <div className="w-full md:w-1/4">
          <div className="mb-6 border border-gray-200 p-5 rounded-2xl shadow">
            <div>
              <p className='font-semibold'>تصویر شاخص</p>

              {imageUrl && (
                <div className="relative mt-3">
                  <img src={imageUrl} alt={imageAlt || "پیش‌ نمایش"} className="rounded-md w-full" />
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
                      className="absolute top-2 right-2 text-red-600 text-lg z-9999"
                      aria-label="Close modal"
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
            </div>
            <div>
              <Label className='mt-4'>توضیح تصویر</Label>
              <input type="text" value={imageAlt} onChange={e => setImageAlt(e.target.value)}
                className="w-full p-2 rounded-md border border-gray-300" />
            </div>

            <div>
              <Label className='mt-4 font-semibold text-l'>کنونیکال</Label>
              <input type="text" value={canonical} onChange={e => setCanonical(e.target.value)}
                className="w-full  p-2 rounded-md border border-gray-300" />
            </div>
          </div>

          <div className="p-4 border rounded-2xl border-gray-200 shadow mt-8">
            <label className="block mb-2 font-semibold">کتگوری </label>
            <label className="block mt-4 text-sm font-medium text-gray-700">دسته‌ بندی</label>
            <select
              className="mt-1 block w-full rounded border-gray-300 border p-2 focus:border-blue-500 focus:ring-blue-500 text-sm bg-blue-100"
              defaultValue="" value={categoryId}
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
            <select className="mt-1 block w-full rounded border-gray-300 border p-2 focus:border-blue-500 focus:ring-blue-500 text-sm bg-blue-100">
              <option value="">فارسی</option>
            </select>
            <label className="block mt-4 text-sm font-medium text-gray-700">Subcategory</label>
            <select className="mt-1 block w-full rounded border-gray-300 border p-2 focus:border-blue-500 focus:ring-blue-500 text-sm bg-blue-100">
              <option value="">select a category</option>
            </select>
          </div>
          {/* Post status (draft/published) select */}
          <div className="mt-6 border border-gray-200 p-5 rounded-2xl ">
            <label className="block mb-2 font-semibold">زمان انتشار</label>

            {!allowScheduling ? (
              <div className="bg-gray-100 p-3 rounded-md text-gray-700">
                این پست قبلاً منتشر شده است و نمی‌توان زمان انتشار آن را تغییر داد.
              </div>
            ) : (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowCalendar(!showCalendar)}
                    className="w-full p-2 border border-gray-300 rounded-md text-right"
                    disabled={!allowScheduling}
                  >
                    {publishDate ?
                      new Date(publishDate).toLocaleString('fa-IR') :
                      'انتخاب تاریخ انتشار'}
                  </button>
                  {showCalendar && allowScheduling && (
                    <div className="absolute top-20 z-10 mt-1 rounded-b-md">
                      <Calendar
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
            )}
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
                    setAllowScheduling(true);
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
            {showMessage && (
              <MessageModal
                message={status || ''}
                onClose={() => {
                  setShowMessage(false);
                  setStatus(null);
                }}
              />
            )}
          </div>
        </div>
      </div>


    </AdminLayout>
  );
}
