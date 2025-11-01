import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '../../../layout/AdminLayout'
import TiptapEditor from '../../../components/form/editor'
import Label from '@/components/form/Label'
import ImageSelector from '@/components/uppy/imageselector'
import Image from 'next/image'
import { 
  FaSave, 
  FaTimes, 
  FaImage, 
  FaLink, 
  FaSearch, 
  FaFileAlt,
  FaFolder,
  FaCheckCircle,
  FaArrowLeft
} from 'react-icons/fa';

type SelectedMedia = {
  id: string;
  url: string;
  type: "image" | "video";
};

export default function EditPost() {
  const router = useRouter()
  const postId = router.query.id as string

  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<string | null>(null)
  const [showSuccessModal, setShowSuccessModal] = useState(false)

  // Fields (initially null)
  const [title, setTitle] = useState<string | null>(null)
  const [slug, setSlug] = useState<string | null>(null)
  const [seoTitle, setSeoTitle] = useState<string | null>(null)
  const [description, setDescription] = useState<string | null>(null)
  const [seoDescription, setSeoDescription] = useState<string | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [imageAlt, setImageAlt] = useState<string | null>(null)
  const [canonical, setCanonical] = useState<string | null>(null)
  const [content, setContent] = useState<string | null>(null)

  // Modal and folders/images state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [folders, setFolders] = useState<string[]>([])
  const [selectedFolder, setSelectedFolder] = useState('')
  const [uploadedImages, setUploadedImages] = useState<{ url: string; fileName: string }[]>([])
  const [selectedImages, setSelectedImages] = useState<SelectedMedia[]>([]);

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
      const res = await fetch('/api/update-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      })
      const json = await res.json()
      const post = json.data?.category
      if (post) {
        setTitle(post.title || '')
        setSlug(post.slug || '')
        setSeoTitle(post.seoTitle || '')
        setDescription(post.description || '')
        setSeoDescription(post.seoDescription || '')
        setImageUrl(post.imageUrl || '')
        setImageAlt(post.imageAlt || '')
        setCanonical(post.canonical || '')
        setContent(post.content || '')
        setLoading(false)
      } else {
        setStatus('❌ دسته‌بندی پیدا نشد')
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
          setSelectedFolder(data.folders[0])
        }
      }
    }
    fetchFolders()
  }, [])

  // Handle form submit to update category
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!title?.trim()) {
      setStatus('❌ عنوان دسته‌بندی الزامی است');
      return;
    }

    try {
      const res = await fetch('/api/update-category', {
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
      })

      const json = await res.json()

      if (!res.ok) {
        setStatus('❌ خطا در بروزرسانی: ' + (json.message || 'خطای ناشناخته'))
        console.error(json.errors)
        return
      }

      setShowSuccessModal(true)
    } catch (err) {
      console.error(err)
      setStatus('❌ خطای سرور رخ داد')
    }
  }

  const handleSuccessModalClose = () => {
    setShowSuccessModal(false)
    router.push('/categories')
  }

  const inputFields = [
    {
      label: "عنوان دسته‌بندی",
      value: title || '',
      onChange: (value: string) => setTitle(value),
      placeholder: "عنوان دسته‌بندی را وارد کنید...",
      icon: FaFolder,
      required: true
    },
    {
      label: "آدرس صفحه (Slug)",
      value: slug || '',
      onChange: (value: string) => setSlug(value),
      placeholder: "آدرس صفحه را وارد کنید...",
      icon: FaLink
    },
    {
      label: "عنوان سئو",
      value: seoTitle || '',
      onChange: (value: string) => setSeoTitle(value),
      placeholder: "عنوان سئو را وارد کنید...",
      icon: FaSearch
    },
    {
      label: "آدرس کنونیکال",
      value: canonical || '',
      onChange: (value: string) => setCanonical(value),
      placeholder: "آدرس کنونیکال را وارد کنید...",
      icon: FaLink
    }
  ]

  if (loading || title === null) {
    return (
      <AdminLayout>
        <div className="min-h-screen bg-gray-50/30 flex items-center justify-center">
          <div className="flex flex-col items-center justify-center gap-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <span className="text-gray-600">در حال بارگذاری اطلاعات دسته‌بندی...</span>
          </div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-50/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">ویرایش دسته‌بندی</h1>
                <p className="mt-2 text-sm text-gray-600">
                  به‌روزرسانی اطلاعات دسته‌بندی موجود
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-6">
            {/* Main Form */}
            <div className="lg:w-3/4">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                  <FaFolder className="text-blue-600" size={24} />
                  <h2 className="text-xl font-semibold text-gray-800">فرم ویرایش دسته‌بندی</h2>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Input Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {inputFields.map(({ label, value, onChange, placeholder, icon: Icon, required }) => (
                      <div key={label} className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700">
                          {label} {required && <span className="text-red-500">*</span>}
                        </label>
                        <div className="relative">
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                            <Icon size={18} />
                          </div>
                          <input
                            type="text"
                            value={value}
                            onChange={(e) => onChange(e.target.value)}
                            placeholder={placeholder}
                            className="w-full pr-10 pl-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Description Fields */}
                  <div className="grid grid-cols-1 gap-6">
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">
                        <FaFileAlt className="inline ml-1 text-gray-400" size={16} />
                        توضیحات دسته‌بندی
                      </label>
                      <textarea
                        placeholder="توضیحات دسته‌بندی را وارد کنید..."
                        value={description || ''}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={4}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 resize-none"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">
                        <FaSearch className="inline ml-1 text-gray-400" size={16} />
                        توضیحات سئو
                      </label>
                      <textarea
                        placeholder="توضیحات سئو را وارد کنید..."
                        value={seoDescription || ''}
                        onChange={(e) => setSeoDescription(e.target.value)}
                        rows={3}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 resize-none"
                      />
                    </div>
                  </div>

                  {/* Content Editor */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      محتوا
                    </label>
                    <div className="rounded-xl overflow-hidden">
                      {content !== null && (
                        <TiptapEditor
                          key={postId}
                          value={content}
                          onChange={setContent}
                        />
                      )}
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-end gap-4 pt-4 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => router.push('/categories')}
                      className="flex items-center gap-2 px-6 py-3 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 transition-all duration-200 font-medium"
                    >
                      <FaArrowLeft />
                      بازگشت به لیست
                    </button>
                    <button
                      type="submit"
                      className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-green-600 to-green-700 text-white hover:from-green-700 hover:to-green-800 transition-all duration-200 font-medium"
                    >
                      <FaSave />
                      ذخیره تغییرات
                    </button>
                  </div>

                  {/* Error Status Message */}
                  {status && (
                    <div className="p-4 rounded-xl bg-red-50 text-red-700 border border-red-200">
                      {status}
                    </div>
                  )}
                </form>
              </div>
            </div>

            {/* Sidebar */}
            <div className="lg:w-1/4">
              {/* Image Section */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-25">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <FaImage className="text-blue-600" />
                  تصویر شاخص
                </h3>
                
                {imageUrl ? (
                  <div className="relative group mb-4">
                    <Image 
                      src={imageUrl} 
                      alt={imageAlt || 'پیش‌نمایش تصویر شاخص'} 
                      width={280} 
                      height={180} 
                      className="rounded-xl w-full h-48 object-cover border-2 border-white shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="absolute top-3 right-3 bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center hover:bg-red-600 shadow-lg transition-all duration-200 opacity-0 group-hover:opacity-100"
                    >
                      <FaTimes className="text-sm" />
                    </button>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center mb-4 hover:border-blue-400 hover:bg-blue-50/50 transition-all duration-200">
                    <FaImage className="text-gray-400 mx-auto mb-3" size={48} />
                    <p className="text-gray-500 text-sm mb-3">تصویری انتخاب نشده است</p>
                  </div>
                )}
                
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium mb-4"
                >
                  انتخاب تصویر
                </button>

                {/* Image Alt Text */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    توضیح تصویر (Alt Text)
                  </label>
                  <input
                    type="text"
                    value={imageAlt || ''}
                    onChange={(e) => setImageAlt(e.target.value)}
                    placeholder="توضیح تصویر را وارد کنید..."
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 text-sm"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Image Selection Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl h-[80vh] overflow-hidden flex flex-col">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">انتخاب تصویر شاخص</h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors duration-200"
                >
                  <FaTimes className="text-xl" />
                </button>
              </div>
              
              <div className="flex-1 overflow-hidden">
                <ImageSelector
                  folders={folders}
                  selectedFolder={selectedFolder}
                  setSelectedFolder={setSelectedFolder}
                  selectedImages={selectedImages}
                  setSelectedImages={setSelectedImages}
                  setIsModalOpen={setIsModalOpen}
                  multiple={false}
                  onConfirm={(selected: { id: string; url: string }[]) => {
                    if (selected.length > 0) setImageUrl(selected[0].url)
                    setIsModalOpen(false)
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Success Modal */}
        {showSuccessModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 text-center">
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <FaCheckCircle className="text-green-600 text-2xl" />
                </div>
              </div>
              
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                موفقیت آمیز!
              </h3>
              
              <p className="text-gray-600 mb-6">
                دسته‌بندی با موفقیت بروزرسانی شد.
              </p>
              
              <button
                onClick={handleSuccessModalClose}
                className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium"
              >
                بازگشت به لیست دسته‌بندی‌ها
              </button>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}