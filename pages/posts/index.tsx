'use client';

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AdminLayout from "../../layout/AdminLayout"
import { FaPlus, FaEdit, FaTrash, FaEye, FaStar } from 'react-icons/fa'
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
  rating?: number | null
}

export default function PostsTable() {
  const [posts, setPosts] = useState<Post[]>([])
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filteredPosts, setFilteredPosts] = useState<Post[]>([])
  const [hoverRating, setHoverRating] = useState<{ [postId: string]: number }>({})
  const [selectedRatings, setSelectedRatings] = useState<{ [postId: string]: number }>({})
  const [successMessage, setSuccessMessage] = useState('')

  // چک‌باکس‌های انتخابی
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  // دیالوگ تایید حذف گروهی
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false)

  const router = useRouter()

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
              rating
            }
          }
        `,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setPosts(data.data.posts)

        const ratingsObj: { [postId: string]: number } = {}
        data.data.posts.forEach((post: Post) => {
          ratingsObj[post.id] = post.rating ?? 0
        })
        setSelectedRatings(ratingsObj)
      })
      .catch((err) => console.error('Error loading posts:', err))
  }

  useEffect(() => {
    fetchPosts()
  }, [])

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

  // به‌روزرسانی امتیاز پست
  const updateRating = async (postId: string, rating: number) => {
    try {
      const res = await fetch('http://localhost:3000/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `
            mutation UpdatePostRating($id: ID!, $rating: Int) {
              updatePost(
                where: { id: $id }
                data: { rating: $rating }
              ) {
                id
                rating
              }
            }
          `,
          variables: { id: postId, rating },
        }),
      })

      const result = await res.json()
      if (result.errors) {
        throw new Error(result.errors[0].message)
      }
      setSuccessMessage('امتیاز شما ثبت شد')
      setTimeout(() => setSuccessMessage(''), 3000)
    } catch (error) {
      console.error('Error updating rating:', error)
      alert('خطا در ذخیره امتیاز')
    }
  }

  // رندر ستاره‌های تعاملی امتیازدهی
  const renderInteractiveStars = (postId: string) => {
    const selectedRating = selectedRatings[postId] ?? 0
    const hoverValue = hoverRating[postId] ?? 0

    return (
      <div className="flex justify-center gap-[2px] cursor-pointer select-none">
        {Array.from({ length: 5 }).map((_, index) => {
          const starIndex = index + 1
          const isActive = hoverValue ? starIndex <= hoverValue : starIndex <= selectedRating
          return (
            <FaStar
              key={index}
              size={18}
              className={isActive ? 'text-yellow-400' : 'text-gray-300'}
              onMouseEnter={() =>
                setHoverRating((prev) => ({ ...prev, [postId]: starIndex }))
              }
              onMouseLeave={() =>
                setHoverRating((prev) => ({ ...prev, [postId]: 0 }))
              }
              onClick={() => {
                setSelectedRatings((prev) => ({ ...prev, [postId]: starIndex }))
                updateRating(postId, starIndex)
              }}
            />
          )
        })}
      </div>
    )
  }

  // حذف یک پست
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
          variables: { id: deleteId },
        }),
      })

      const result = await res.json()
      if (result.errors) {
        throw new Error(result.errors[0].message)
      }

      alert('✅ پست با موفقیت حذف شد')
      fetchPosts()
    } catch (error) {
      console.error('Delete error:', error)
      alert('❌ حذف پست انجام نشد')
    } finally {
      setIsModalOpen(false)
      setDeleteId(null)
    }
  }

  // حذف گروهی (یک به یک)
  const bulkDeletePosts = async () => {
    if (selectedIds.length === 0) return

    try {
      for (const id of selectedIds) {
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
            variables: { id },
          }),
        })

        const result = await res.json()
        if (result.errors) {
          throw new Error(result.errors[0].message)
        }
      }
      alert('✅ حذف انتخاب‌ شده‌ها با موفقیت انجام شد')
      setSelectedIds([])
      fetchPosts()
    } catch (error) {
      console.error('Bulk delete error:', error)
      alert('❌ حذف گروهی با خطا مواجه شد')
    } finally {
      setIsBulkDeleteModalOpen(false)
    }
  }

  // تغییر انتخاب تکی
  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  // تغییر انتخاب همه
  const toggleSelectAll = () => {
    const currentPosts = searchTerm.trim() ? filteredPosts : posts
    if (selectedIds.length === currentPosts.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(currentPosts.map((p) => p.id))
    }
  }

  const currentPosts = searchTerm.trim() ? filteredPosts : posts

  return (
    <AdminLayout>
      <div className="relative min-h-[400px]">

        {/* پیام موفقیت */}
        {successMessage && (
          <div className="fixed bottom-5 left-1/2 transform -translate-x-1/2 bg-green-600 text-white py-2 px-6 rounded-lg shadow-lg z-50 animate-fade-in-out">
            {successMessage}
          </div>
        )}

        {/* هدر: جستجو، دکمه افزودن، حذف گروهی (بدون تعداد) */}
        <div className="flex justify-between mb-10 border-b-4 border-gray-200 pb-6">
          <div>
            <h1 className="font-semibold">پست‌ها</h1>
          </div>

          <div className="flex justify-end w-2/3 gap-3">
            <div className="relative w-1/2">
              <input
                type="text"
                placeholder="جستجو بر اساس عنوان..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-gray-100 p-2 border rounded-md shadow-sm text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <svg className="w-[15px] absolute left-3 bottom-[17px]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M11.5 21C16.7 21 21 16.7 21 11.5C21 6.3 16.7 2 11.5 2C6.3 2 2 6.3 2 11.5C2 16.7 6.3 21 11.5 21Z"
                  stroke="#292D32" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
                />
                <path
                  d="M22 22L20 20"
                  stroke="#292D32" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* دکمه حذف گروهی بدون نمایش تعداد */}
            {selectedIds.length > 0 && (
              <div className="flex items-center gap-3 bg-red-50 p-2 px-4 rounded-lg">
                <button
                  onClick={() => setIsBulkDeleteModalOpen(true)}
                  className="bg-red-600 text-white px-3 py-1.5 rounded hover:bg-red-700 transition text-sm"
                >
                  حذف انتخاب‌شده‌ها
                </button>
              </div>
            )}

            <button
              onClick={() => router.push('/posts/add')}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
            >
              <FaPlus /> افزودن پست جدید
            </button>
          </div>
        </div>

        {/* جدول */}
        <div className="overflow-hidden rounded-xl border bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
          <div className="max-w-full overflow-x-auto">
            <div className="min-w-[1102px]">
              <Table>
                <TableHeader className="border-b dark:border-white/[0.05]">
                  <TableRow>
                    <TableCell
                      isHeader
                      className="px-5 py-4 text-gray-600 border-gray-200 text-center"
                    >
                      {/* چک‌باکس انتخاب همه */}
                      <input
                        type="checkbox"
                        checked={selectedIds.length === currentPosts.length && currentPosts.length > 0}
                        onChange={toggleSelectAll}
                        aria-label="انتخاب همه"
                      />
                    </TableCell>

                    <TableCell
                      isHeader
                      className="px-5 py-4 text-gray-600 border-gray-200 text-center"
                    >
                      عنوان
                    </TableCell>
                    <TableCell isHeader className="px-5 py-3 font-semibold text-gray-500 text-center border-r">
                      توضیحات
                    </TableCell>
                    <TableCell isHeader className="px-5 py-3 font-semibold text-gray-500 text-center border-r">
                      امتیاز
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
                  {currentPosts
                    .slice()
                    .reverse()
                    .map((post) => (
                      <TableRow key={post.id}>
                        <TableCell className="px-5 py-4 text-center border">
                          {/* چک‌باکس انتخاب تکی */}
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(post.id)}
                            onChange={() => toggleSelectId(post.id)}
                            aria-label={`انتخاب ${post.title}`}
                          />
                        </TableCell>

                        <TableCell className="px-5 py-4 text-start border">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 overflow-hidden rounded-full bg-gray-100">
                              <Image
                                width={40}
                                height={40}
                                src={post.imageUrl || ''}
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

                        <TableCell className="px-5 py-4 border text-center">
                          {renderInteractiveStars(post.id)}
                        </TableCell>

                        <TableCell className="p-5 text-start text-gray-500 border">
                          {post.createdAt
                            ? new Date(post.createdAt).toLocaleDateString('fa-IR')
                            : '-'}
                        </TableCell>

                        <TableCell className="px-5 py-4 text-start border">
                          <div className="flex items-center justify-between gap-4">
                            <button
                              onClick={() =>
                                router.push(
                                  `/page-view?id=${post.id}&title=${encodeURIComponent(
                                    post.title
                                  )}`
                                )
                              }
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

                        <TableCell
                          className={`text-sm text-center ${
                            post.status === 'published'
                              ? 'bg-green-50 text-green-950'
                              : post.status === 'draft'
                              ? 'bg-orange-100 text-yellow-800'
                              : post.status === 'scheduled'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          <span>
                            {post.status === 'published'
                              ? 'منتشر شده'
                              : post.status === 'draft'
                              ? 'پیش‌ نویس'
                              : post.status === 'scheduled'
                              ? 'زمان‌ بندی شده'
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

      {/* تایید حذف تکی */}
      <ConfirmModal
        isOpen={isModalOpen}
        message="آیا مطمئن هستید که می‌خواهید این پست را حذف کنید؟"
        onConfirm={deletePost}
        onCancel={() => {
          setIsModalOpen(false)
          setDeleteId(null)
        }}
      />

      {/* تایید حذف گروهی */}
      <ConfirmModal
        isOpen={isBulkDeleteModalOpen}
        message="آیا مطمئن هستید که می‌خواهید پست‌های انتخاب شده را حذف کنید؟"
        onConfirm={bulkDeletePosts}
        onCancel={() => setIsBulkDeleteModalOpen(false)}
      />

      <style jsx>{`
        @keyframes fade-in-out {
          0% {
            opacity: 0;
            transform: translateY(10px);
          }
          10% {
            opacity: 1;
            transform: translateY(0);
          }
          90% {
            opacity: 1;
            transform: translateY(0);
          }
          100% {
            opacity: 0;
            transform: translateY(10px);
          }
        }
        .animate-fade-in-out {
          animation: fade-in-out 3s ease forwards;
        }
      `}</style>
    </AdminLayout>
  )
}
