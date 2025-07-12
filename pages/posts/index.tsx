import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AdminLayout from "../../layout/AdminLayout"
import { FaPlus, FaEdit, FaTrash, FaEye } from 'react-icons/fa'
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import Image from "next/image";
import ConfirmModal from '@/components/ui/ConfirmModal';

type Post = {
  id: string
  title: string
  seoDescription?: string | null
  createdAt?: string
  imageUrl?: string | null
  imageAlt?: string | null
  status?: 'draft' | 'published' | 'scheduled' | null
}

export default function PostsTable() {
  const [posts, setPosts] = useState<Post[]>([])
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const router = useRouter()
  const [searchTerm, setSearchTerm] = useState('')
  const [filteredPosts, setFilteredPosts] = useState<Post[]>([])


  const fetchPosts = () => {
    fetch('http://localhost:3000/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          query {
            posts {
              id
              title
              seoDescription
              createdAt
              imageUrl
              imageAlt
              status 
            }
          }
        `,
      }),
    })
      .then((res) => res.json())
      .then((data) => setPosts(data.data.posts))
      .catch((err) => console.error('Error loading posts:', err))
  }

  useEffect(() => {
    fetchPosts()
  }, [])
const [viewCounts, setViewCounts] = useState<Record<string, number>>({});
const fetchPageViews = async () => {
  try {
    const res = await fetch('/api/page-views-report');
    const data = await res.json();
    setViewCounts(data); // به روز رسانی viewCounts با داده‌های جدید
  } catch (error) {
    console.error('خطا در دریافت آمار بازدید:', error);
  }
};


  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredPosts([])
      return
    }

    const matches = posts.filter((post) =>
      post.title.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredPosts(matches)
  }, [searchTerm, posts])


  const deletePost = async () => {
    if (!deleteId) return

    try {
      const res = await fetch('http://localhost:3000/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `
            mutation DeletePost($id: ID!) {
              deletePost(where: { id: $id }) {
                id
              }
            }
          `,
          variables: {
            id: deleteId
          }
        }),
      })

      const result = await res.json()
      if (result.errors) {
        throw new Error(result.errors[0].message)
      }

      alert('✅ Post deleted successfully')
      fetchPosts()
    } catch (error) {
      console.error('Delete error:', error)
      alert('❌ Failed to delete post')
    } finally {
      setIsModalOpen(false)
      setDeleteId(null)
    }
  }

  return (
    <AdminLayout>
      <div className="">

        {/* Add Post Button */}
        <div className="flex justify-between mb-10 border-b-4 border-gray-200 pb-6">
        <div>
          <h1 className='font-semibold'>پست </h1>
        </div>
          {/* Search Input */}
          <div className='flex justify-end w-1/3'>
          <div className='relative w-1/2 ml-6'>
            <input
              type="text"
              placeholder="جستجو بر اساس عنوان..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-100 p-2 border rounded-md shadow-sm text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <svg className='w-[15px] absolute left-3 bottom-[17px]' viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <g id="SVGRepo_bgCarrier" strokeWidth="0"></g>
              <g id="SVGRepo_tracerCarrier" strokeLinecap="round" strokeLinejoin="round"></g>
              <g id="SVGRepo_iconCarrier">
                <path
                  d="M11.5 21C16.7467 21 21 16.7467 21 11.5C21 6.25329 16.7467 2 11.5 2C6.25329 2 2 6.25329 2 11.5C2 16.7467 6.25329 21 11.5 21Z"
                  stroke="#292D32"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M22 22L20 20"
                  stroke="#292D32"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </svg>
          </div>
          <button
            onClick={() => router.push('/posts/add')}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            <FaPlus /> افزودن پست جدید
          </button>
        </div>
        </div>
        {/* Posts Table */}
        <div className="overflow-hidden rounded-xl border bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
          <div className="max-w-full overflow-x-auto">
            <div className="min-w-[1102px]">
              <Table>
                <TableHeader className="border-b dark:border-white/[0.05]">
                  <TableRow>
                    <TableCell isHeader className="px-5 py-4 text-gray-600 border-gray-200 text-center">
                      عنوان
                    </TableCell>
                    <TableCell isHeader className="px-5 py-3 font-semibold text-gray-500 text-center border-r">
                      توضیحات
                    </TableCell>
                    <TableCell isHeader className="px-5 py-3 font-semibold text-gray-500 text-center border-r">
                      تاریخ
                    </TableCell>
                    <TableCell isHeader className="px-5 py-3 font-semibold text-gray-500 text-center border-r">
                      عملیات
                    </TableCell>
                    <TableCell isHeader className="px-5 py-3 font-semibold text-gray-500 text-center border-r">
                      وضعیت
                    </TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {(searchTerm.trim() ? filteredPosts.slice().reverse() : posts.slice().reverse()).map((post) => (
                    <TableRow key={post.id}>
                      
                      <TableCell className="px-5 py-4 text-start border">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 overflow-hidden rounded-full bg-gray-100">
                            <Image
                              width={40}
                              height={40}
                              src={post.imageUrl || '/image'}
                              alt={post.imageAlt || 'Post image'}
                              className="object-cover w-full h-full"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = ''
                              }}
                            />
                          </div>
                          <div>
                            <span className="block font-medium text-gray-800 dark:text-white/90">
                              {post.title}
                            </span>
                           
                          </div>
                        </div>
                      </TableCell>


                      <TableCell className="px-5 py-4 text-start text-gray-600 border">
                        {post.seoDescription
                          ? post.seoDescription.length > 80
                            ? post.seoDescription.slice(0, 80) + '...'
                            : post.seoDescription
                          : '-'}
                      </TableCell>
                      <TableCell className="p-5 text-start text-gray-500 border">
                        {post.createdAt ? new Date(post.createdAt).toLocaleDateString('fa-IR') : '-'}
                      </TableCell>
                      <TableCell className="px-5 py-4 text-start border">
                        <div className="flex items-center justify-between gap-4">
                          <button
                             onClick={() => router.push(`/page-view?id=${post.id}&title=${encodeURIComponent(post.title)}`)}


                            className="flex items-center gap-1 text-green-600 hover:underline"
                          >
                            <FaEye /> نمایش
                          </button>
                          <button
                            onClick={() => router.push(`/posts/edit/${post.id}`)}
                            className="flex items-center justify-between gap-1 text-blue-600 hover:underline"
                          >
                            <FaEdit /> ویرایش
                          </button>
                          <button
                            onClick={() => {
                              setDeleteId(post.id)
                              setIsModalOpen(true)
                            }}
                            className="flex items-center gap-1 text-red-600 hover:underline"
                          >
                            <FaTrash /> حذف
                          </button>
                        </div>
                      </TableCell>
                      <TableCell className={`text-sm text-center ${post.status === 'published'
                        ? 'bg-green-50 text-green-950'
                        : post.status === 'draft'
                          ? 'bg-orange-100 text-yellow-800'
                          : post.status === 'scheduled'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}>
                        <span>
                          {post.status === 'published'
                            ? 'منتشر شده'
                            : post.status === 'draft'
                              ? 'پیش‌نویس'
                              : post.status === 'scheduled'
                                ? 'زمان بندی شده'
                                : 'نامشخص'}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isModalOpen}
        message="آیا مطمئن هستید که می‌خواهید این پست را حذف کنید؟"
        onConfirm={deletePost}
        onCancel={() => {
          setIsModalOpen(false)
          setDeleteId(null)
        }}
      />
    </AdminLayout>
  );
}