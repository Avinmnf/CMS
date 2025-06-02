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
  const router = useRouter()

  const fetchPosts = () => {
    fetch('http://localhost:3000/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          query GetCategories {
            categories {
              id
              title
              seoDescription
              seoTitle
              imageUrl
              createdAt
            }
          }
        `,
      }),
    })
      .then((res) => res.json())
      .then((data) => setPosts(data.data.categories))
      .catch((err) => console.error('Error loading posts:', err))
  }

  useEffect(() => {
    fetchPosts()
  }, [])

  const deletePost = async () => {
    if (!deleteId) return

    const res = await fetch(`/api/delete?id=${deleteId}&type=category`, { method: 'DELETE', credentials: 'include' })

    if (res.ok) {
      alert('✅ Post deleted')
      fetchPosts()
    } else {
      alert('❌ Failed to delete post')
    }

    setIsModalOpen(false)
    setDeleteId(null)
  }
  
  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto p-6">
      <div>
          <h1 className='text-2xl font-shabnam text-black'>
            دسته بندی
          </h1>
        </div>
        {/* دکمه افزودن پست */}
        <div className="flex justify-end mb-6">
          <button
            onClick={() => router.push('/categories/add')}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            <FaPlus /> افزودن دسته بندی جدید
          </button>
        </div>
        {/* جدول پست‌ها */}
        <div className="overflow-hidden rounded-xl border border-gray-300 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
          <div className="max-w-full overflow-x-auto">
            <div className="min-w-[1102px]">
              <Table>
                <TableHeader className="border-b border-gray-200 dark:border-white/[0.05]">
                  <TableRow>
                    <TableCell isHeader className="px-5 py-4 font-shabnam text-lg  text-black border-r border-gray-200 text-center">
                      عنوان
                    </TableCell>
                    <TableCell isHeader className="px-5 py-3  font-shabnam text-lg  text-black text-center border-r">
                      توضیحات
                    </TableCell>
                    <TableCell isHeader className="px-5 py-3  font-shabnam text-lg  text-black text-center border-r">
                      تاریخ
                    </TableCell>
                    <TableCell isHeader className="px-5 py-3  font-shabnam text-lg text-black text-center border-r">
                      عملیات
                    </TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y  divide-gray-200 dark:divide-white/[0.05]">
                  {posts.map((post) => (
                    <TableRow key={post.id}>
                      <TableCell className="px-5 py-4 text-center ">
                        <div className="flex items-center gap-3 ">
                          <div className="w-10 h-10 overflow-hidden rounded-full">
                            <Image
                              width={48}
                              height={48}
                              src={post.imageUrl || '/img'}
                              alt="Post"
                              className="object-cover w-12 h-12"
                            />
                          </div>
                          <div>
                            <span className="block font-medium text-gray-800 dark:text-white/90">
                              {post.title}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-5 py-4 text-center text-gray-600 border">
                        {post.seoDescription
                          ? post.seoDescription.length > 80
                            ? post.seoDescription.slice(0, 80) + '...'
                            : post.seoDescription
                          : '-'}
                      </TableCell>
                      <TableCell className="px-5 py-4  text-gray-500 border items-center text-center">
                        {new Date(post.createdAt || '').toLocaleDateString('fa-IR')}
                      </TableCell>
                      <TableCell className="px-4 py-2 text-center">
                        <div className="flex items-center justify-between">
                          <button
                            onClick={() => router.push(`/categories/view/${post.id}`)}
                            className="flex items-center gap-1 text-green-600 hover:underline"
                          >
                            <FaEye /> نمایش
                          </button>
                          <button
                            onClick={() => router.push(`/categories/edit/${post.id}`)}
                            className="flex items-center  gap-1 text-blue-600 hover:underline"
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

      {/*modal for deleting the cat*/}
      <ConfirmModal
        isOpen={isModalOpen}
        message="آیا مطمئن هستید که می‌ خواهید این پست را حذف کنید؟"
        onConfirm={deletePost}
        onCancel={() => {
          setIsModalOpen(false)
          setDeleteId(null)
        }}
      />
    </AdminLayout>
  )
}
