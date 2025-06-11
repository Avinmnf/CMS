import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '../../../layout/AdminLayout'
import TiptapEditor from '../../../components/form/editor'
import Label from '@/components/form/Label'
import ImageSelector from '@/components/uppy/imageselector'


export default function EditPost() {
  const router = useRouter()
  const postId = router.query.id as string

  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<string | null>(null)

  // فیلدها
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [seoTitle, setSeoTitle] = useState('')
  const [description, setDescription] = useState('')
  const [seoDescription, setSeoDescription] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [imageAlt, setImageAlt] = useState('')
  const [canonical, setCanonical] = useState('')
  const [content, setContent] = useState('')

  // Modal state to open/close ImageSelector
  const [isImageSelectorOpen, setIsImageSelectorOpen] = useState(false)
  const [selectedFolder, setSelectedFolder] = useState('') // default
  const [uploadedImages, setUploadedImages] = useState<{ url: string, fileName: string }[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [folders, setFolders] = useState<string[]>([])

  useEffect(() => {
    if (!postId) return
    const fetchPost = async () => {
      const query = `
        query {
          category(where: { id: "${postId}" }) {
            title
            slug
            seoTitle
            description
            seoDescription
            imageUrl
            imageAlt
            canonical
            content
          }
        }
      `
      const res = await fetch('http://localhost:3000/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      })
      const json = await res.json()
      const post = json.data?.category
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
        setLoading(false)
      } else {
        setStatus('❌ پست پیدا نشد')
        setLoading(false)
      }
    }

    fetchPost()
  }, [postId])

  const handleSubmit = async (e: any) => {
    e.preventDefault()
    const mutation = `
      mutation {
        updateCategory(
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
            content: ${JSON.stringify(content)},
          }
        ) {
          id
          title
        }
      }
    `
    const res = await fetch('http://localhost:3000/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: mutation }),
    })

    const json = await res.json()
    if (json.data?.updateCategory) {
      setStatus('✅ کتگوری با موفقیت بروزرسانی شد!')
    } else {
      setStatus('❌ خطا در بروزرسانی پست')
      console.error(json.errors)
    }
  }

  const handleOpenImageSelector = () => setIsImageSelectorOpen(true);
  const handleCloseImageSelector = () => setIsImageSelectorOpen(false);


  // ImageSelector will update imageUrl and imageAlt via props callbacks
  const handleImageSelect = (url: string, alt: string) => {
    setImageUrl(url);
    setImageAlt(alt);
    setIsImageSelectorOpen(false);
  }

  useEffect(() => {
    // Fetch folders
    fetch('/api/folders') // replace with your actual API endpoint
      .then(res => res.json())
      .then(data => setFolders(data))
      .catch(console.error)

    // Fetch uploaded images
    fetch('/api/images') // replace with your actual API endpoint
      .then(res => res.json())
      .then(data => setUploadedImages(data))
      .catch(console.error)
  }, [])


  if (loading) return <p style={{ textAlign: 'center', padding: 40 }}>در حال بارگذاری...</p>
  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6">
      <div className="w-full md:w-3/4">
          <form onSubmit={handleSubmit} className="space-y-6">
            <h2 className="text-2xl font-shabnam mb-6 text-black">ویرایش دسته بندی</h2>
            <div>
              <Label className='mb-1.5 block text-gray-700 dark:text-gray-400 font-bold text-md'>عنوان</Label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} required
                className="w-full  mt-1 p-2 rounded-md border border-gray-300" />
            </div>

            <div>
              <Label className='mb-1.5 block text-gray-700 dark:text-gray-400 font-bold text-md'>آدرس صفحه</Label>
              <input type="text" value={slug} onChange={e => setSlug(e.target.value)} required
                className="w-full  mt-1 p-2 rounded-md border border-gray-300" placeholder="آدرس صفحه" />
            </div>

            <div>
              <Label className='mb-1.5 block text-gray-700 dark:text-gray-400 font-bold text-md'>عنوان سئو</Label>
              <input type="text" value={seoTitle} onChange={e => setSeoTitle(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300" placeholder="عنوان سئو" />
            </div>
            <div>
              <Label className='mb-1.5 block text-gray-700 dark:text-gray-400 font-bold text-md'>توضیحات</Label>
              <textarea value={description} onChange={e => setDescription(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300" placeholder="توضیحات پست" />
            </div>
            <div>
              <Label className='mb-1.5 block text-gray-700 dark:text-gray-400 font-bold text-md'>توضیحات متا</Label>
              <textarea value={seoDescription} onChange={e => setSeoDescription(e.target.value)}
                className="w-full mt-1 p-2 text-sm rounded-md border border-gray-300" placeholder="توضیحات متا" />
            </div>
            <div>
              <Label className='mb-1.5 block text-gray-700 dark:text-gray-400 font-bold text-md'>محتوا</Label>
              <TiptapEditor value={content} onChange={setContent} />
            </div>
            <div className="flex justify-center">
              <button type="submit"
                className="px-6 py-3 text-white bg-blue-700 rounded-md hover:bg-blue-800">
                ذخیره تغییرات
              </button>
            </div>
            {status && <p className="text-center text-green-600">{status}</p>}
          </form>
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
                      uploadedImages={uploadedImages}
                      setSelectedImageUrl={setImageUrl}
                      setIsModalOpen={setIsModalOpen}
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
              <Label className='mt-4'>کنونیکال</Label>
              <input type="text" value={canonical} onChange={e => setCanonical(e.target.value)}
                className="w-full  p-2 rounded-md border border-gray-300" />
            </div>
          </div>
            <div className="p-4 border rounded mt-12 bg-gray-50">
              <label className="block  mt-4 mb-2 text-xl font-shabnam text-black">زبان </label>
              <select className="mt-1 p-2 border-2 block w-full bg-blue-100 rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm">
                <option value="" className='text-black'>فارسی</option>
              </select>
            </div>
        </div>
      </div>

    </AdminLayout>
  );


}

