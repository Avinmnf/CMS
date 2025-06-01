import { use, useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '../../../layout/AdminLayout'
import TiptapEditor from '../../../components/form/editor'
import Label from '@/components/form/Label'

export default function EditPost() {
  const router = useRouter()
  const postId = router.query.id as string

  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<string | null>(null)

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
  const [statusDraft, setStatusDraft] = useState(false) // ✅ added
  const [categories, setCategory] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState('');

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
          isSlider
          isFeature
          isImportant
          isDeleted
          category {
            id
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
        setStatusDraft(post.status === 'draft')
        setCategoryId(post.category?.id)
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

  const handleSubmit = async (e: any) => {
    e.preventDefault()
  
    const statusValue = statusDraft ? "draft" : "published";
  
    const mutation = `
      mutation UpdatePost {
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
            content: """${content}""",
            isSlider: ${isSlider},
            isFeature: ${isFeature},
            isImportant: ${isImportant},
            isDeleted: ${isDeleted},
            status: "${statusValue}",
            category: {
              connect: { id: "${categoryId}" }
            }
          }
        ) {
          id
          title
          status
          category {
            id
            title
          }
        }
      }
    `
  
    const res = await fetch('http://localhost:3000/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: mutation }),
    })
  
    const json = await res.json()
  
    if (json.data?.updatePost) {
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

            <h2 className="text-2xl font-bold mb-4">ویرایش پست</h2>

            <div>
              <Label>عنوان</Label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} required
                className="w-full mt-1 p-2 rounded-md border border-gray-300" />
            </div>

            <div>
              <Label>آدرس صفحه</Label>
              <input type="text" value={slug} onChange={e => setSlug(e.target.value)} required
                className="w-full mt-1 p-2 rounded-md border border-gray-300" placeholder="آدرس صفحه" />
            </div>

            <div>
              <Label>عنوان سئو</Label>
              <input type="text" value={seoTitle} onChange={e => setSeoTitle(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300" placeholder="عنوان سئو" />
            </div>
            <div>
              <Label>توضیحات</Label>
              <textarea value={description} onChange={e => setDescription(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300" placeholder="توضیحات پست" />
            </div>
            <div>
              <Label>توضیحات متا</Label>
              <textarea value={seoDescription} onChange={e => setSeoDescription(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border border-gray-300" placeholder="توضیحات متا" />
            </div>
            <div className="space-y-2">
              <label><input type="checkbox" checked={isSlider} onChange={e => setIsSlider(e.target.checked)} /> نمایش در اسلایدر</label><br />
              <label><input type="checkbox" checked={isFeature} onChange={e => setIsFeature(e.target.checked)} /> پست ویژه</label><br />
              <label><input type="checkbox" checked={isImportant} onChange={e => setIsImportant(e.target.checked)} /> پست مهم</label><br />
              <label><input type="checkbox" checked={isDeleted} onChange={e => setIsDeleted(e.target.checked)} /> حذف شده</label><br />
              <label><input type="checkbox" checked={statusDraft} onChange={e => setStatusDraft(e.target.checked)} /> پیش نویس </label>
            </div>

            <div>
              <Label>محتوا</Label>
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
            <label className="block mb-2 font-semibold">تصویر شاخص</label>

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
              <Label className='mt-4 font-semibold text-l'>توضیحات عکس</Label>
              <input type="text" value={imageAlt} onChange={e => setImageAlt(e.target.value)}
                className="w-full p-2 rounded-md border border-gray-300" />
            </div>

            <div>
              <Label className='mt-4 font-semibold text-l'>کنونیکال</Label>
              <input type="text" value={canonical} onChange={e => setCanonical(e.target.value)}
                className="w-full  p-2 rounded-md border border-gray-300" />
            </div>
            <div className="p-4 border rounded mt-12 bg-gray-50">
              <label className="block mb-2 font-semibold">کتگوری </label>

               <label className="block  mt-4 mb-2 text-l font-semibold text-gray-700">زبان </label>
              <select className="mt-1 p-2 border-2 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm">
                <option value="">فارسی</option>
              </select>
              <label className="block  mt-4 mb-2 text-l font-semibold text-gray-700">دسته‌ بندی</label>
              <select
                className="mt-1 p-2 border-2 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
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
             
              <label className="block  mt-4 mb-2 text-l font-semibold text-gray-700">زیر مجموعه</label>
              <select className="mt-1 p-2 border-2 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm">
                <option value="">یک کتگوری را انتخاب کنید</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
