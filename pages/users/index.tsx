// use client
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminLayout from "../../layout/AdminLayout";
import { FaPlus, FaEdit, FaTrash, FaEye } from "react-icons/fa";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Image from "next/image";

type User = {
  id: string;
  name: string;
  email?: string | null;
  createdAt?: string;
  role?: { name: string } | null;
  gender?: string | null;
  imageUrl?: string | null;
};

const genderMap: Record<string, string> = {
  male: "مرد",
  female: "زن",
  other: "سایر",
};

export default function UsersTable() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkDelete, setIsBulkDelete] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);

 const fetchUsers = async () => {
  setLoading(true);
  try {
    const res = await fetch("/api/users");
    const data: User[] = await res.json();
    // مرتب‌سازی از جدیدترین به قدیمی‌ترین
    const sorted = data.sort(
      (a, b) => new Date(b.createdAt || "").getTime() - new Date(a.createdAt || "").getTime()
    );
    setUsers(sorted);
  } catch (err) {
    console.error(err);
  } finally {
    setLoading(false);
  }
};
const updateUserInList = (updatedUser: User) => {
  setUsers(prev => {
    const updated = prev.map(u => (u.id === updatedUser.id ? updatedUser : u));
    // بعد از آپدیت هم مرتب نگه می‌داریم
    return updated.sort(
      (a, b) => new Date(b.createdAt || "").getTime() - new Date(a.createdAt || "").getTime()
    );
  });
};

  useEffect(() => {
    fetchUsers();
  }, []);

  const displayedUsers = searchTerm
    ? users.filter(u => u.name.toLowerCase().includes(searchTerm.toLowerCase()))
    : users;

  const toggleUserSelection = (id: string) => {
    setSelectedUserIds(prev => {
      const copy = new Set(prev);
      copy.has(id) ? copy.delete(id) : copy.add(id);
      return copy;
    });
  };

  const toggleSelectAll = () => {
    if (selectedUserIds.size === displayedUsers.length) {
      setSelectedUserIds(new Set());
    } else {
      setSelectedUserIds(new Set(displayedUsers.map(u => u.id)));
    }
  };

  const deleteUser = async (id: string) => {
    try {
      await fetch("/api/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      setUsers(prev => prev.filter(u => u.id !== id));
      setSelectedUserIds(prev => {
        const copy = new Set(prev);
        copy.delete(id);
        return copy;
      });
    } catch (err) {
      console.error(err);
    }
  };

  const deleteSelectedUsers = async () => {
    const ids = Array.from(selectedUserIds);
    if (!ids.length) return;
    try {
      await fetch("/api/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      setUsers(prev => prev.filter(u => !ids.includes(u.id)));
      setSelectedUserIds(new Set());
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <AdminLayout>
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 border-b-4 border-gray-200 pb-6">
          <h1 className="text-xl font-semibold text-gray-900">لیست کاربران</h1>

          <div className="flex items-center mt-4 md:mt-0 space-x-4 space-x-reverse">
            {selectedUserIds.size > 0 && (
              <button
                onClick={() => { setIsModalOpen(true); setIsBulkDelete(true); }}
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
                onChange={e => setSearchTerm(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded gap-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm flex-grow"
              />
              <button
                onClick={() => router.push("/users/add")}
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
                    checked={displayedUsers.length > 0 && selectedUserIds.size === displayedUsers.length}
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
                <TableRow><TableCell className="text-center py-10">در حال بارگذاری...</TableCell></TableRow>
              ) : displayedUsers.length === 0 ? (
                <TableRow><TableCell className="text-center py-10">کاربری یافت نشد</TableCell></TableRow>
              ) : displayedUsers.map(user => (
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
                        <Image src={user.imageUrl} alt={user.name} width={50} height={50} className=" object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gray-200"></div>
                      )}
                      <span>{user.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="px-5 py-4 text-center border">{user.email || "-"}</TableCell>
                  <TableCell className="px-5 py-4 text-center border">{user.createdAt ? new Date(user.createdAt).toLocaleDateString("fa-IR") : "-"}</TableCell>
                  <TableCell className="px-5 py-4 text-center border">{user.gender ? genderMap[user.gender.toLowerCase()] || user.gender : "-"}</TableCell>
                  <TableCell className="px-5 py-4 text-center border">{user.role?.name || "-"}</TableCell>
                  <TableCell className="px-5 py-4 text-center border">
                    <div className="flex items-center justify-center gap-4">
                      <button className="text-green-600 hover:underline"><FaEye /> مشاهده</button>
                      <button onClick={() => router.push(`/users/edit/${user.id}`)} className="text-blue-600 hover:underline"><FaEdit /> ویرایش</button>
                      <button
                        onClick={() => { setDeleteId(user.id); setIsBulkDelete(false); setIsModalOpen(true); }}
                        className="text-red-600 hover:underline"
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

      <ConfirmModal
        isOpen={isModalOpen}
        message={isBulkDelete
          ? `آیا مطمئن هستید که می‌خواهید ${selectedUserIds.size} کاربر را حذف کنید؟`
          : "آیا مطمئن هستید که می‌خواهید این کاربر را حذف کنید؟"}
        onConfirm={() => {
          if (isBulkDelete) deleteSelectedUsers();
          else if (deleteId) deleteUser(deleteId);
          setIsModalOpen(false);
          setDeleteId(null);
          setIsBulkDelete(false);
        }}
        onCancel={() => { setIsModalOpen(false); setDeleteId(null); setIsBulkDelete(false); }}
      />
    </AdminLayout>
  );
}
