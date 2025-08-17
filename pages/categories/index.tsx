'use client'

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
  seoDescription?: string
  createdAt?: string
  imageUrl?: string
  imageAlt?: string
}

export default function PostsTable() {
  const [posts, setPosts] = useState<Post[]>([])
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const router = useRouter()

  const filteredPosts = posts.filter(post =>
    post.title.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const fetchPosts = async () => {
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'list' }),
      })
      const data = await res.json()
      setPosts(data.categories || [])
    } catch (err) {
      console.error('Error loading posts:', err)
    }
  }

  useEffect(() => {
    fetchPosts()
  }, [])

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredPosts.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(filteredPosts.map((post) => post.id))
    }
  }

  const toggleSelectOne = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id))
    } else {
      setSelectedIds([...selectedIds, id])
    }
  }

  const deletePost = async () => {
    if (!deleteId) return

    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id: deleteId }),
      })

      if (res.ok) {
        alert('✅ حذف شد')
        fetchPosts()
      } else {
        alert('❌ حذف ناموفق بود')
      }
    } catch (err) {
      console.error(err)
      alert('❌ خطا در سرور')
    }

    setIsModalOpen(false)
    setDeleteId(null)
  }

  const deleteSelected = async () => {
    for (const id of selectedIds) {
      await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id }),
      })
    }
    alert('✅ حذف دسته‌ جمعی انجام شد')
    setSelectedIds([])
    fetchPosts()
  }

  return (
    <AdminLayout>
      <div className="">
        {/* Header */}
        <div className="flex justify-between mb-10 border-b-4 border-gray-200 pb-6">
          <div>
            <h1 className='font-semibold'>دسته بندی</h1>
          </div>
          {/* جستجو + دکمه‌ها */}
          <div className='flex justify-end w-2/3 gap-3'>
            <div className='relative w-1/2'>
              <input
                type="text"
                placeholder="جستجو بر اساس عنوان..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-gray-100 p-2 border rounded-md shadow-sm text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <svg className='w-[15px] absolute left-3 bottom-[17px]' viewBox="0 0 24 24" fill="none">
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

            {selectedIds.length > 0 && (
              <button
                onClick={deleteSelected}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
              >
                حذف انتخاب‌شده‌ها
              </button>
            )}

            <button
              onClick={() => router.push('/categories/add')}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
            >
              <FaPlus /> افزودن دسته‌ بندی جدید
            </button>
          </div>
        </div>

        {/* جدول */}
        <div className="overflow-hidden rounded-xl border border-gray-300 bg-white">
          <div className="max-w-full overflow-x-auto">
            <div className="min-w-[1100px]">
              <Table>
                <TableHeader className="border-b border-gray-200">
                  <TableRow>
                    <TableCell isHeader className="px-3 py-4 text-center border-r">
                      <input
                        type="checkbox"
                        checked={selectedIds.length === filteredPosts.length}
                        onChange={toggleSelectAll}
                      />
                    </TableCell>
                    <TableCell isHeader className="px-5 py-4 font-shabnam text-lg text-center border-r">عنوان</TableCell>
                    <TableCell isHeader className="px-5 py-4 font-shabnam text-lg text-center border-r">توضیحات</TableCell>
                    <TableCell isHeader className="px-5 py-4 font-shabnam text-lg text-center border-r">تاریخ</TableCell>
                    <TableCell isHeader className="px-5 py-4 font-shabnam text-lg text-center border-r">عملیات</TableCell>
                  </TableRow>
                </TableHeader>

                <TableBody className="divide-y divide-gray-200">
                  {(searchTerm.trim() ? filteredPosts : posts).slice().reverse().map((post) => (
                    <TableRow key={post.id}>
                      <TableCell className="px-3 py-4 text-center border">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(post.id)}
                          onChange={() => toggleSelectOne(post.id)}
                        />
                      </TableCell>
                      <TableCell className="px-5 py-4 text-center">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 overflow-hidden rounded-full">
                            <Image
                              width={320}
                              height={340}
                              src={post.imageUrl || '/Image'}
                              alt={post.imageAlt || 'Post'}
                              className="object-cover w-12 h-12"
                            />
                          </div>
                          <span className="font-medium text-gray-800">{post.title}</span>
                        </div>
                      </TableCell>
                      <TableCell className="px-5 py-4 text-center text-gray-600 border">
                        {post.seoDescription
                          ? post.seoDescription.length > 80
                            ? post.seoDescription.slice(0, 80) + '...'
                            : post.seoDescription
                          : '-'}
                      </TableCell>
                      <TableCell className="px-5 py-4 text-center text-gray-500 border">
                        {new Date(post.createdAt || '').toLocaleDateString('fa-IR')}
                      </TableCell>
                      <TableCell className="px-4 py-2 text-center">
                        <div className="flex items-center justify-center gap-3">
                          <button
                            onClick={() => router.push(`/categories/view/${post.id}`)}
                            className="flex items-center gap-1 text-green-600 hover:underline"
                          >
                            <FaEye /> نمایش
                          </button>
                          <button
                            onClick={() => router.push(`/categories/edit/${post.id}`)}
                            className="flex items-center gap-1 text-blue-600 hover:underline"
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
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      </div>

      {/* modal حذف تکی */}
      <ConfirmModal
        isOpen={isModalOpen}
        message="آیا مطمئن هستید که می‌خواهید این دسته‌بندی را حذف کنید؟"
        onConfirm={deletePost}
        onCancel={() => {
          setIsModalOpen(false)
          setDeleteId(null)
        }}
      />
    </AdminLayout>
  )
}
