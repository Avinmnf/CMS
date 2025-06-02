import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '../../../layout/AdminLayout'
import TiptapEditor from '../../../components/form/editor'
import Label from '@/components/form/Label'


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
      setStatus('✅ پست با موفقیت بروزرسانی شد!')
    } else {
      setStatus('❌ خطا در بروزرسانی پست')
      console.error(json.errors)
    }
  }
  if (loading) return <p style={{ textAlign: 'center', padding: 40 }}>در حال بارگذاری...</p>
  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6 px-6 py-4 max-w-7xl mx-auto">
        <div className="w-full md:w-3/4">
          <form onSubmit={handleSubmit} className="space-y-6">
            <h2 className="text-2xl font-shabnam mb-6 text-black">ویرایش دسته بندی</h2>
            <div>
              <Label className='text-xl font-shabnam text-black'>عنوان</Label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} required
                className="w-full  mt-1 p-2 rounded-md border border-gray-300" />
            </div>

            <div>
              <Label className='text-xl font-shabnam text-black'>آدرس صفحه</Label>
              <input type="text" value={slug} onChange={e => setSlug(e.target.value)} required
                className="w-full  mt-1 p-2 rounded-md border border-gray-300" placeholder="آدرس صفحه" />
            </div>

            <div>
              <Label className='text-xl font-shabnam text-black'>عنوان سئو</Label>
              <input type="text" value={seoTitle} onChange={e => setSeoTitle(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300" placeholder="عنوان سئو" />
            </div>
            <div>
              <Label className='text-xl font-shabnam text-black'>توضیحات</Label>
              <textarea value={description} onChange={e => setDescription(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300" placeholder="توضیحات پست" />
            </div>
            <div>
              <Label className='text-xl font-shabnam text-black'>توضیحات متا</Label>
              <textarea value={seoDescription} onChange={e => setSeoDescription(e.target.value)}
                className="w-full mt-1 p-2 text-sm rounded-md border border-gray-300" placeholder="توضیحات متا" />
            </div>
            <div>
              <Label className='text-xl font-shabnam text-black'>محتوا</Label>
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
          <div className="bg-gray-25 p-4 border rounded-lg shadow">
            <label className="block mb-1 text-xl font-shabnam text-black">تصویر شاخص</label>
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
                  ×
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
            <div>
              <Label className='mt-4 text-xl font-shabnam text-black'>توضیحات عکس</Label>
              <input type="text" value={imageAlt} onChange={e => setImageAlt(e.target.value)} placeholder='توضیحات عکس'
                className="w-full p-2 rounded-md  text-sm border border-gray-300" />
            </div>

            <div>
              <Label className='mt-4 text-xl font-shabnam text-black'>کنونیکال</Label>
              <input type="text" value={canonical} onChange={e => setCanonical(e.target.value)} placeholder='کنونیکال'
                className="w-full  p-2 rounded-md border text-sm border-gray-300" />
            </div>
            <div className="p-4 border rounded mt-12 bg-gray-50">
              <label className="block  mt-4 mb-2 text-xl font-shabnam text-black">زبان </label>
              <select className="mt-1 p-2 border-2 block w-full bg-blue-100 rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm">
                <option value="" className='text-black'>فارسی</option>
              </select>
            </div>
          </div>
        </div>
      </div>

    </AdminLayout>
  );


}

