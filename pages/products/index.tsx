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



export default function ProductTabel() {
    const router = useRouter()
    const [searchTerm, setSearchTerm] = useState('')


    return (
        <AdminLayout>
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
        </AdminLayout>
    );
}