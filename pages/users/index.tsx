"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from "../../layout/AdminLayout";
import { FaPlus, FaEdit, FaTrash, FaEye } from 'react-icons/fa';
import {
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableRow,
} from "../../components/ui/table";
import ConfirmModal from '@/components/ui/ConfirmModal';
import Image from 'next/image';

type User = {
    id: string
    name: string
    email?: string | null
    createdAt?: string
    role?: { name: string } | null
    gender?: string | null
    imageUrl?: string | null
}

const genderMap: Record<string, string> = {
    male: 'مرد',
    female: 'زن',
    other: 'سایر',
}

export default function UsersTable() {
    const endpoint = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";
    const [users, setUsers] = useState<User[]>([]);
    const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [hiddenUserIds, setHiddenUserIds] = useState<Set<string>>(new Set());
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState('');
    const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
    const [isBulkDelete, setIsBulkDelete] = useState(false);

    const fetchUsers = () => {
        setLoading(true);
        fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query: `
                query {
                    users {
                        id
                        name
                        email
                        createdAt
                        gender
                        role {
                            name
                        }
                        imageUrl
                    }
                }
                `,
            }),
        })
            .then((res) => res.json())
            .then((data) => {
                const allUsers: User[] = data.data.users;
                const hiddenIdsFromStorage = localStorage.getItem('hiddenUserIds');
                const hiddenSet = hiddenIdsFromStorage ? new Set<string>(JSON.parse(hiddenIdsFromStorage)) : new Set<string>();
                setHiddenUserIds(hiddenSet);
                const visibleUsers = allUsers.filter(u => !hiddenSet.has(u.id));
                setUsers(visibleUsers);
            })
            .catch((err) => console.error('Error loading users:', err))
            .finally(() => setLoading(false));
    }

    useEffect(() => {
        fetchUsers();
    }, []);

    useEffect(() => {
        if (searchTerm.trim() === '') {
            setFilteredUsers([]);
            return;
        }
        const matches = users.filter((user) =>
            user.name.toLowerCase().includes(searchTerm.toLowerCase())
        );
        setFilteredUsers(matches);
    }, [searchTerm, users]);

    const displayedUsers = searchTerm.trim() === '' ? users : filteredUsers;

    const saveHiddenIdsToStorage = (hiddenSet: Set<string>) => {
        localStorage.setItem('hiddenUserIds', JSON.stringify(Array.from(hiddenSet)));
    }

    const hideUser = async (id: string) => {
        try {
            await fetch('http://localhost:3000/api/graphql', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    query: `
          mutation DeleteUser($id: ID!) {
            deleteUser(where: { id: $id }) {
              id
            }
          }
        `,
                    variables: { id },
                }),
            });
            setUsers(prev => prev.filter(u => u.id !== id));
            setSelectedUserIds(prev => {
                const copy = new Set(prev);
                copy.delete(id);
                return copy;
            });
        } catch (error) {
            console.error('Error deleting user:', error);
        }
    };

    const deleteselectedusers = async () => {
        try {
            const ids = Array.from(selectedUserIds);
            await Promise.all(ids.map(id =>
                fetch('http://localhost:3000/api/graphql', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        query: `
            mutation DeleteUser($id: ID!) {
              deleteUser(where: { id: $id }) {
                id
              }
            }
          `,
                        variables: { id },
                    }),
                })
            ));

            setUsers(prev => prev.filter(u => !selectedUserIds.has(u.id)));
            setSelectedUserIds(new Set());
        } catch (error) {
            console.error('Error deleting users:', error);
        }
    };



    const toggleUserSelection = (id: string) => {
        setSelectedUserIds(prev => {
            const copy = new Set(prev);
            if (copy.has(id)) {
                copy.delete(id);
            } else {
                copy.add(id);
            }
            return copy;
        });
    };

    const toggleSelectAll = () => {
        if (selectedUserIds.size === displayedUsers.length) {
            setSelectedUserIds(new Set());
        } else {
            setSelectedUserIds(new Set(displayedUsers.map(user => user.id)));
        }
    };

    const areAllSelected = displayedUsers.length > 0 && selectedUserIds.size === displayedUsers.length;

    return (
        <AdminLayout>
            <div className="w-full px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 border-b-4 border-gray-200 pb-6">
                    <h1 className="text-xl font-semibold text-gray-900">لیست کاربران</h1>

                    <div className="flex items-center mt-4 md:mt-0 space-x-4 space-x-reverse">
                        {selectedUserIds.size > 0 && (
                            <button
                                onClick={() => {
                                    setIsModalOpen(true);
                                    setIsBulkDelete(true);
                                }}
                                className="flex items-center gap-2 bg-red-600 text-white px-5 py-2 rounded-lg shadow-md hover:bg-red-700 transition duration-300"
                            >
                                <FaTrash /> حذف {selectedUserIds.size} کاربر
                            </button>
                        )}
                        <div className="flex items-center mt-4 md:mt-0 space-x-4 space-x-reverse max-w-xs w-full">
                            <input
                                type="text"
                                placeholder="جستجو بر اساس نام..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="px-4 py-2 border border-gray-300 rounded gap-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm flex-grow"
                            />

                            <button
                                onClick={() => router.push('/users/add')}
                                className="bg-blue-600 mr-4 text-white px-4 py-2 rounded shadow hover:bg-blue-700 flex gap-2 items-center"
                            >
                                <FaPlus /> افزودن
                            </button>
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
                    <Table className="min-w-full">
                        <TableHeader className="border-b bg-gray-50">
                            <TableRow>
                                <TableCell isHeader className="px-5 py-4 text-gray-600 text-center border-r">
                                    <input
                                        type="checkbox"
                                        checked={areAllSelected}
                                        onChange={toggleSelectAll}
                                    />
                                </TableCell>
                                <TableCell isHeader className="px-5 py-4 text-gray-600 text-center border-r">نام</TableCell>
                                <TableCell isHeader className="px-5 py-4 text-gray-600 text-center border">ایمیل</TableCell>
                                <TableCell isHeader className="px-5 py-4 text-gray-600 text-center border">تاریخ ثبت</TableCell>
                                <TableCell isHeader className="px-5 py-4 text-gray-600 text-center border">جنسیت</TableCell>
                                <TableCell isHeader className="px-5 py-4 text-gray-600 text-center border">نقش</TableCell>
                                <TableCell isHeader className="px-5 py-4 text-gray-600 text-center">عملیات</TableCell>
                            </TableRow>
                        </TableHeader>

                        <TableBody className="divide-y">
                            {loading ? (
                                <TableRow>
                                    <TableCell className="text-center py-10">در حال بارگذاری...</TableCell>
                                </TableRow>
                            ) : displayedUsers.length === 0 ? (
                                <TableRow>
                                    <TableCell className="text-center py-10">کاربری یافت نشد</TableCell>
                                </TableRow>
                            ) : (
                                displayedUsers.slice().reverse().map(user => (
                                    <TableRow key={user.id} className="hover:bg-gray-50">
                                        <TableCell className="px-5 py-4 text-center border">
                                            <input
                                                type="checkbox"
                                                checked={selectedUserIds.has(user.id)}
                                                onChange={() => toggleUserSelection(user.id)}
                                            />
                                        </TableCell>
                                        <TableCell className="px-5 py-4 text-center border">
                                            <div className="flex items-center justify-center gap-3">
                                                {user.imageUrl ? (
                                                    <Image src={user.imageUrl} alt={user.name} width={260} height={270} className="w-10 h-10 rounded-full object-cover" />
                                                ) : (
                                                    <div className="w-10 h-10 rounded-full bg-gray-200"></div>
                                                )}
                                                <span>{user.name}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="px-5 py-4 text-center border">{user.email}</TableCell>
                                        <TableCell className="px-5 py-4 text-center border">
                                            {user.createdAt ? new Date(user.createdAt).toLocaleDateString('fa-IR') : '-'}
                                        </TableCell>
                                        <TableCell className="px-5 py-4 text-center border">
                                            {user.gender ? genderMap[user.gender.toLowerCase()] || user.gender : '-'}
                                        </TableCell>
                                        <TableCell className="px-5 py-4 text-center border">{user.role?.name || '-'}</TableCell>
                                        <TableCell className="px-5 py-4 text-center border">
                                            <div className="flex items-center justify-center gap-4">
                                                <button
                                                    //onClick={() => router.push(`/page-view?id=${user.id}&title=${encodeURIComponent(user.name)}`)}
                                                    className="text-green-600 hover:underline"
                                                >
                                                    <FaEye /> مشاهده
                                                </button>
                                                <button
                                                    onClick={() => router.push(`/users/edit/${user.id}`)}
                                                    className="text-blue-600 hover:underline"
                                                >
                                                    <FaEdit /> ویرایش
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setDeleteId(user.id);
                                                        setIsBulkDelete(false);
                                                        setIsModalOpen(true);
                                                    }}
                                                    className="text-red-600 hover:underline"
                                                >
                                                    <FaTrash /> حذف
                                                </button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            <ConfirmModal
                isOpen={isModalOpen}
                message={
                    isBulkDelete
                        ? `آیا مطمئن هستید که می‌خواهید ${selectedUserIds.size} کاربر را حذف کنید؟`
                        : "آیا مطمئن هستید که می‌خواهید این کاربر را حذف کنید؟"
                }
                onConfirm={() => {
                    if (isBulkDelete) {
                        deleteselectedusers();
                    } else if (deleteId) {
                        hideUser(deleteId);
                    }
                    setIsModalOpen(false);
                    setDeleteId(null);
                    setIsBulkDelete(false);
                }}                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            
                onCancel={() => {
                    setIsModalOpen(false);
                    setDeleteId(null);
                    setIsBulkDelete(false);
                }}
            />
        </AdminLayout>
    )
}
