import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '../../../layout/AdminLayout'
import TiptapEditor from '../../../components/form/editor'
import Label from '@/components/form/Label'
import ImageSelector from '@/components/uppy/imageselector'
import Image from 'next/image'

export default function EditPost() {
  const router = useRouter()
  const postId = router.query.id as string
  const endpoint = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';

  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<string | null>(null)

  // Fields
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [seoTitle, setSeoTitle] = useState('')
  const [description, setDescription] = useState('')
  const [seoDescription, setSeoDescription] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [imageAlt, setImageAlt] = useState('')
  const [canonical, setCanonical] = useState('')
  const [content, setContent] = useState('')

  // Modal and folders/images state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [folders, setFolders] = useState<string[]>([])
  const [selectedFolder, setSelectedFolder] = useState('')
  const [uploadedImages, setUploadedImages] = useState<{ url: string; fileName: string }[]>([])
  type SelectedImage = { id: string; url: string };
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);

  // Fetch post data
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
      const res = await fetch(endpoint, {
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

  // Fetch folders on mount
  useEffect(() => {
    async function fetchFolders() {
      const res = await fetch('/api/folders')
      if (res.ok) {
        const data = await res.json()
        if (data.folders?.length) {
          setFolders(data.folders)
          setSelectedFolder(data.folders[0]) // default to first folder
        }
      }
    }
    fetchFolders()
  }, [])

  // Fetch images for selected folder when modal is open or folder changes
  useEffect(() => {
    if (!isModalOpen || !selectedFolder) return

    async function fetchImages() {
      const res = await fetch(`/api/gallery-images?folder=${encodeURIComponent(selectedFolder)}`)
      if (res.ok) {
        const data = await res.json()
        const adaptedImages = (data.images || []).map((img: { id: string; url: string }) => ({
          id: img.id,
          url: img.url,
          fileName: img.url.split('/').pop() || '',
        }))
        setUploadedImages(adaptedImages)
      }
    }
    fetchImages()
  }, [isModalOpen, selectedFolder])

  // Handle form submit to update category
<<<<<<< HEAD
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  try {
    const res = await fetch('/api/update-category', {
=======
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
    const res = await fetch(endpoint, {
>>>>>>> 89c955fce0c7f1efc3e4c81cce06e80b2f93bf15
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: postId,
        title,
        slug,
        seoTitle,
        seoDescription,
        description,
        imageUrl,
        imageAlt,
        canonical,
        content,
      }),
    });

    const json = await res.json();

    if (!res.ok) {
      setStatus('❌ خطا در بروزرسانی: ' + (json.message || 'خطای ناشناخته'));
      console.error(json.errors);
      return;
    }

    setStatus('✅ دسته‌بندی با موفقیت بروزرسانی شد!');
  } catch (err) {
    console.error(err);
    setStatus('❌ خطای سرور رخ داد');
  }
};


  if (loading) return <p style={{ textAlign: 'center', padding: 40 }}>در حال بارگذاری...</p>

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6">
        <div className="w-full md:w-3/4">
          <form onSubmit={handleSubmit} className="space-y-6">
            <h2 className="text-2xl font-shabnam mb-6 text-black">ویرایش دسته بندی</h2>
            {/* title, slug, seoTitle, description, seoDescription, content inputs */}
            <div>
              <Label className="mb-1.5 block text-gray-700 font-bold text-md">عنوان</Label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full mt-1 p-2 rounded-md border border-gray-300"
              />
            </div>
            <div>
              <Label className="mb-1.5 block text-gray-700 font-bold text-md">آدرس صفحه</Label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                required
                className="w-full mt-1 p-2 rounded-md border border-gray-300"
                placeholder="آدرس صفحه"
              />
            </div>
            <div>
              <Label className="mb-1.5 block text-gray-700 font-bold text-md">عنوان سئو</Label>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300"
                placeholder="عنوان سئو"
              />
            </div>
            <div>
              <Label className="mb-1.5 block text-gray-700 font-bold text-md">توضیحات</Label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300"
                placeholder="توضیحات پست"
              />
            </div>
            <div>
              <Label className="mb-1.5 block text-gray-700 font-bold text-md">توضیحات متا</Label>
              <textarea
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                className="w-full mt-1 p-2 text-sm rounded-md border border-gray-300"
                placeholder="توضیحات متا"
              />
            </div>
            <div>
              <Label className="mb-1.5 block text-gray-700 font-bold text-md">محتوا</Label>
              <TiptapEditor value={content} onChange={setContent} />
            </div>
            <div className="flex justify-center">
              <button
                type="submit"
                className="px-6 py-3 text-white bg-blue-700 rounded-md hover:bg-blue-800"
              >
                ذخیره تغییرات
              </button>
            </div>
            {status && <p className="text-center text-green-600">{status}</p>}
          </form>
        </div>

        {/* Sidebar for image selection */}
        <div className="w-full md:w-1/4">
          <div className="mb-6 border border-gray-200 p-5 rounded-2xl shadow">
            <p className="font-semibold">تصویر شاخص</p>

            {imageUrl && (
              <div className="relative mt-3">
                <Image src={imageUrl} alt={imageAlt || 'پیش‌ نمایش'} width={320} height={340} className="rounded-md w-full" />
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
                <div className="bg-white p-4 rounded-2xl shadow w-8/12 h-8/12 overflow-hidden relative">
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="absolute top-2 right-2 text-red-600 text-lg z-50"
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
            <div>
              <Label className="mt-4">توضیح تصویر</Label>
              <input
                type="text"
                value={imageAlt}
                onChange={(e) => setImageAlt(e.target.value)}
                className="w-full p-2 rounded-md border border-gray-300"
              />
            </div>

            <div>
              <Label className="mt-4">کنونیکال</Label>
              <input
                type="text"
                value={canonical}
                onChange={(e) => setCanonical(e.target.value)}
                className="w-full p-2 rounded-md border border-gray-300"
              />
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
