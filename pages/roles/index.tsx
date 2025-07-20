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

type Role = {
    id: string;
    name: string;
    imageUrl?: string;
};

export default function RolesTable() {
    const [roles, setRoles] = useState<Role[]>([]);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedRoles, setSelectedRoles] = useState<string[]>([]);  // اضافه شده
    const [isDeleteMultipleModalOpen, setIsDeleteMultipleModalOpen] = useState(false);
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState('');
    const [filteredRoles, setFilteredRoles] = useState<Role[]>([]);
    const [newRoleName, setNewRoleName] = useState('');
    const [loading, setLoading] = useState(false);

 const fetchRoles = () => {
    fetch('http://localhost:3000/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            query: `
            query {
                roles {
                    id
                    name
                    imageUrl
                    
                }
            }
        `,
        }),
    })
        .then((res) => res.json())
        .then((data) => {
            const allRoles = data.data.roles;
            const hidden = getHiddenRoleIds();
            const visibleRoles = allRoles.filter((role: Role) => !hidden.includes(role.id));
            setRoles(visibleRoles);
        })
        .catch((err) => console.error('Error loading roles:', err));
};


    useEffect(() => {
        fetchRoles();
    }, []);

    useEffect(() => {
        if (searchTerm.trim() === '') {
            setFilteredRoles([]);
            return;
        }
        const matches = roles.filter((role) =>
            role.name.toLowerCase().includes(searchTerm.toLowerCase())
        );
        setFilteredRoles(matches);
    }, [searchTerm, roles]);

const deleteRole = () => {
    if (!deleteId) return;

    // حذف از localStorage
    addHiddenRoleId(deleteId);
    setRoles(prev => prev.filter(role => role.id !== deleteId));
    setSelectedRoles(prev => prev.filter(id => id !== deleteId));
    setIsModalOpen(false);
    setDeleteId(null);
};


const getHiddenRoleIds = (): string[] => {
    if (typeof window === 'undefined') return [];
    return JSON.parse(localStorage.getItem('hiddenRoles') || '[]');
};

const addHiddenRoleId = (id: string) => {
    const hidden = getHiddenRoleIds();
    const updated = [...new Set([...hidden, id])];
    localStorage.setItem('hiddenRoles', JSON.stringify(updated));
};

const addMultipleHiddenRoleIds = (ids: string[]) => {
    const hidden = getHiddenRoleIds();
    const updated = [...new Set([...hidden, ...ids])];
    localStorage.setItem('hiddenRoles', JSON.stringify(updated));
};



    // حذف چندتایی
const deleteMultipleRoles = () => {
    if (selectedRoles.length === 0) return;
    addMultipleHiddenRoleIds(selectedRoles);
    setRoles(prev => prev.filter(role => !selectedRoles.includes(role.id)));
    setSelectedRoles([]);
    setIsDeleteMultipleModalOpen(false);
};




    // مدیریت انتخاب چک‌باکس
    const toggleRoleSelection = (id: string) => {
        setSelectedRoles(prev => 
            prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
        );
    };

    const toggleSelectAll = () => {
        const currentList = filteredRoles.length > 0 ? filteredRoles : roles;
        if (selectedRoles.length === currentList.length) {
            setSelectedRoles([]);
        } else {
            setSelectedRoles(currentList.map(role => role.id));
        }
    };

    const displayedRoles = filteredRoles.length > 0 ? filteredRoles : roles;

    const allSelected = selectedRoles.length > 0 && selectedRoles.length === displayedRoles.length;

    const someSelected = selectedRoles.length > 0 && selectedRoles.length < displayedRoles.length;

    const handleAddRole = async () => {
        if (!newRoleName.trim()) return;

        setLoading(true);
        const res = await fetch('/api/roles/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: newRoleName }),
        });

        if (res.ok) {
            setNewRoleName('');
            fetchRoles(); // بارگذاری مجدد نقش‌ها
        }
        setLoading(false);
    };

    return (
        <AdminLayout>
            <div>
                <div className="flex justify-between mb-10 border-b-4 border-gray-200 pb-6">
                    <div>
                        <h1 className="font-semibold">مدیریت نقش‌ ها</h1>
                    </div>
                    <div className="flex justify-end w-1/3">
                        <div className="relative w-1/2 ml-6">
                            <input
                                type="text"
                                placeholder="جستجو بر اساس عنوان..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full bg-gray-100 p-2 border rounded-md shadow-sm text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                        </div>
                        <button
                            onClick={() => router.push('/roles/add')}
                            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
                        >
                            <FaPlus /> افزودن نقش جدید
                        </button>
                    </div>
                </div>

                <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:gap-4 gap-2">
                

                    {/* ✅ دکمه حذف چندتایی و تعداد انتخاب شده‌ها */}
                    {selectedRoles.length > 0 && (
                        <div className="flex items-center gap-3 mt-1 sm:mt-0">
                        <button
                            className="px-4 py-1 rounded text-white bg-red-600 hover:bg-red-700"
                            onClick={() => setIsDeleteMultipleModalOpen(true)}
                        >
                            حذف انتخاب شده‌ها
                        </button>
                        <span className="text-sm text-gray-600">
                            {selectedRoles.length} نقش انتخاب شده است
                        </span>
                        </div>
                    )}
                </div>



                <div className="overflow-hidden rounded-xl border bg-white">
                    <div className="max-w-full ">
                        <div className="min-w-[600px]">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableCell
                                            isHeader
                                            className="px-5 py-4 text-gray-600 text-center border"
                                        >
                                            {/* چک‌باکس انتخاب همه */}
                                            <input
                                                type="checkbox"
                                                checked={allSelected}
                                                ref={input => {
                                                    if (input) input.indeterminate = someSelected;
                                                }}
                                                onChange={toggleSelectAll}
                                            />
                                        </TableCell>
                                        <TableCell isHeader className="px-5 py-4 text-gray-600 text-center border">
                                            تصویر
                                        </TableCell>
                                        <TableCell isHeader className="px-5 py-4 text-gray-600 text-center border">
                                            عنوان
                                        </TableCell>
                                        <TableCell isHeader className="px-5 py-4 text-gray-600 text-center border">
                                            عملیات
                                        </TableCell>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {displayedRoles
                                        .slice()
                                        .reverse()
                                        .map((role) => (
                                            <TableRow key={role.id} className=''>
                                                <TableCell className="px-5 py-4 border text-center">
                                                    {/* چک‌باکس انتخاب تکی */}
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedRoles.includes(role.id)}
                                                        onChange={() => toggleRoleSelection(role.id)}
                                                    />
                                                </TableCell>
                                                <TableCell className="px-5 py-4 border text-center">
                                                    {role.imageUrl ? (
                                                        <img
                                                            src={role.imageUrl}
                                                            alt={`تصویر نقش ${role.name}`}
                                                            className="mx-auto w-12 h-12 rounded object-cover"
                                                        />
                                                    ) : (
                                                        <span className="text-gray-400">بدون تصویر</span>
                                                    )}
                                                </TableCell>
                                                <TableCell className="px-5 py-4 border text-center">
                                                    <span className="font-medium text-gray-800">{role.name}</span>
                                                </TableCell>
                                                <TableCell className="px-5 py-4 border text-center">
                                                    <div className="flex justify-center gap-3">
                                                        <button
                                                            onClick={() => router.push(`/roles/edit/${role.id}`)}
                                                            className="flex items-center gap-1 text-blue-600 hover:underline"
                                                        >
                                                            <FaEdit /> ویرایش
                                                        </button>
                                                        <button
                                                            onClick={() => router.push(`/roles/${role.id}/permissions`)}
                                                            className="flex items-center gap-1 text-green-600 hover:underline"
                                                        >
                                                            <FaEye /> سطح دسترسی
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                setDeleteId(role.id);
                                                                setIsModalOpen(true);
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

            {/* مودال حذف تک */}
            <ConfirmModal
                isOpen={isModalOpen}
                message="آیا مطمئن هستید که می‌خواهید این نقش را حذف کنید؟"
                onConfirm={deleteRole}
                onCancel={() => {
                    setIsModalOpen(false);
                    setDeleteId(null);
                }}
            />

            {/* مودال حذف چندتایی */}
            <ConfirmModal
                isOpen={isDeleteMultipleModalOpen}
                message={`آیا مطمئن هستید که می‌خواهید ${selectedRoles.length} نقش انتخاب شده را حذف کنید؟`}
                onConfirm={deleteMultipleRoles}
                onCancel={() => setIsDeleteMultipleModalOpen(false)}
            />
        </AdminLayout>
    );
}
