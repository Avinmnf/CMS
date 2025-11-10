// use client
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminLayout from "../../layout/AdminLayout";
import { FaPlus, FaEdit, FaTrash, FaEye, FaSearch, FaFilter, FaSort } from "react-icons/fa";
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

type SortField = "name" | "email" | "createdAt" | "role";
type SortDirection = "asc" | "desc";

export default function UsersTable() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkDelete, setIsBulkDelete] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<SortField>("createdAt");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users");
      const data: User[] = await res.json();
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

  useEffect(() => {
    fetchUsers();
  }, []);

  // Filter and sort users
  const displayedUsers = React.useMemo(() => {
    let filtered = users.filter(user => 
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (roleFilter !== "all") {
      filtered = filtered.filter(user => user.role?.name === roleFilter);
    }

    return filtered.sort((a, b) => {
      let aValue: any = a[sortField];
      let bValue: any = b[sortField];

      if (sortField === "role") {
        aValue = a.role?.name;
        bValue = b.role?.name;
      }

      if (sortField === "createdAt") {
        aValue = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        bValue = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      }

      if (aValue === undefined || aValue === null) return sortDirection === "asc" ? -1 : 1;
      if (bValue === undefined || bValue === null) return sortDirection === "asc" ? 1 : -1;

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [users, searchTerm, sortField, sortDirection, roleFilter]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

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

  const getRoleOptions = () => {
    const roles = Array.from(new Set(users.map(u => u.role?.name).filter(Boolean))) as string[];
    return ["all", ...roles];
  };

  // Custom table cell components to handle the TypeScript issues
  const SortableHeaderCell = ({ 
    field, 
    children 
  }: { 
    field: SortField; 
    children: React.ReactNode;
  }) => (
    <div 
      className="flex items-center justify-end gap-2 cursor-pointer hover:text-gray-900 transition-colors"
      onClick={() => handleSort(field)}
    >
      {children}
      <FaSort className={`text-gray-400 text-xs ${
        sortField === field ? "text-blue-500" : ""
      }`} />
    </div>
  );

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-50/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header Section */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">مدیریت کاربران</h1>
                <p className="mt-2 text-sm text-gray-600">
                  مدیریت و نظارت بر حساب‌های کاربری سیستم
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                {selectedUserIds.size > 0 && (
                  <button
                    onClick={() => { setIsModalOpen(true); setIsBulkDelete(true); }}
                    className="flex items-center justify-center gap-2 bg-red-500 text-white px-6 py-3 rounded-xl shadow-sm hover:bg-red-600 transition-all duration-200 font-medium"
                  >
                    <FaTrash className="text-sm" />
                    حذف {selectedUserIds.size} کاربر
                  </button>
                )}

                <button
                  onClick={() => router.push("/users/add")}
                  className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-xl shadow-sm hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium"
                >
                  <FaPlus className="text-sm" />
                  افزودن کاربر جدید
                </button>
              </div>
            </div>
          </div>

          {/* Filters and Search Section */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Search Input */}
              <div className="flex-1 relative">
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                  <FaSearch />
                </div>
                <input
                  type="text"
                  placeholder="جستجو بر اساس نام یا ایمیل..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pr-10 pl-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                />
              </div>

              {/* Role Filter */}
              <div className="flex gap-4">
                <div className="relative min-w-[140px]">
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                    <FaFilter className="text-sm" />
                  </div>
                  <select
                    value={roleFilter}
                    onChange={e => setRoleFilter(e.target.value)}
                    className="w-full pr-10 pl-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50 appearance-none"
                  >
                    <option value="all">همه نقش‌ها</option>
                    {getRoleOptions().slice(1).map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Table Section */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {/* Table Header with Stats */}
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium text-gray-700">
                    {displayedUsers.length} کاربر
                  </span>
                  {selectedUserIds.size > 0 && (
                    <span className="text-sm text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                      {selectedUserIds.size} مورد انتخاب شده
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <Table className="min-w-full">
                <TableHeader className="bg-gray-50/80">
                  <TableRow className="border-b border-gray-100">
                    <TableCell isHeader className="px-6 py-4 text-center w-12">
                      <input
                        type="checkbox"
                        checked={displayedUsers.length > 0 && selectedUserIds.size === displayedUsers.length}
                        onChange={toggleSelectAll}
                        className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                      />
                    </TableCell>
                    <TableCell 
                      isHeader 
                      className="px-6 py-4 text-right font-semibold text-gray-700"
                    >
                      <SortableHeaderCell field="name">
                        نام کاربر
                      </SortableHeaderCell>
                    </TableCell>
                    <TableCell 
                      isHeader 
                      className="px-6 py-4 text-right font-semibold text-gray-700"
                    >
                      <SortableHeaderCell field="email">
                        ایمیل
                      </SortableHeaderCell>
                    </TableCell>
                    <TableCell 
                      isHeader 
                      className="px-6 py-4 text-right font-semibold text-gray-700"
                    >
                      <SortableHeaderCell field="createdAt">
                        تاریخ عضویت
                      </SortableHeaderCell>
                    </TableCell>
                    <TableCell isHeader className="px-6 py-4 text-right font-semibold text-gray-700">
                      جنسیت
                    </TableCell>
                    <TableCell 
                      isHeader 
                      className="px-6 py-4 text-right font-semibold text-gray-700"
                    >
                      <SortableHeaderCell field="role">
                        نقش
                      </SortableHeaderCell>
                    </TableCell>
                    <TableCell isHeader className="px-6 py-4 text-center font-semibold text-gray-700">
                      عملیات
                    </TableCell>
                  </TableRow>
                </TableHeader>

                <TableBody className="divide-y divide-gray-100">
                  {loading ? (
                    <TableRow>
                      <TableCell className="px-6 py-12 text-center" >
                        <div className="flex flex-col items-center justify-center gap-3">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                          <span className="text-gray-500">در حال بارگذاری کاربران...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : displayedUsers.length === 0 ? (
                    <TableRow>
                      <TableCell className="px-6 py-12 text-center" >
                        <div className="flex flex-col items-center justify-center gap-3 text-gray-500">
                          <FaSearch className="text-3xl opacity-50" />
                          <span className="text-lg">کاربری یافت نشد</span>
                          {searchTerm || roleFilter !== "all" ? (
                            <button
                              onClick={() => { setSearchTerm(""); setRoleFilter("all"); }}
                              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                            >
                              پاک کردن فیلترها
                            </button>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : displayedUsers.map(user => (
                    <TableRow 
                      key={user.id} 
                      className="hover:bg-gray-50/50 transition-colors duration-150 border-b border-gray-100 last:border-b-0"
                    >
                      <TableCell className="px-6 py-4 text-center">
                        <input
                          type="checkbox"
                          checked={selectedUserIds.has(user.id)}
                          onChange={() => toggleUserSelection(user.id)}
                          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                        />
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            {user.imageUrl ? (
                              <Image 
                                src={user.imageUrl} 
                                alt={user.name} 
                                width={40} 
                                height={40} 
                                className="rounded-full object-cover border-2 border-white shadow-sm"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center border-2 border-white shadow-sm">
                                <span className="text-gray-500 text-sm font-medium">
                                  {user.name.charAt(0)}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="text-right">
                            <div className="font-medium text-gray-900">{user.name}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right">
                        <div className="text-gray-600">{user.email || "-"}</div>
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right">
                        <div className="text-gray-600">
                          {user.createdAt ? new Date(user.createdAt).toLocaleDateString("fa-IR") : "-"}
                        </div>
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          {user.gender ? genderMap[user.gender.toLowerCase()] || user.gender : "-"}
                        </span>
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-200">
                          {user.role?.name || "-"}
                        </span>
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <div className="flex items-center justify-center gap-3">
                          <button 
                            onClick={() => router.push(`/users/edit/${user.id}`)}
                            className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 p-2 rounded-lg hover:bg-blue-50 transition-all duration-200"
                            title="ویرایش"
                          >
                            <FaEdit className="text-sm" />
                          </button>
                          <button
                            onClick={() => { setDeleteId(user.id); setIsBulkDelete(false); setIsModalOpen(true); }}
                            className="flex items-center gap-1.5 text-red-600 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 transition-all duration-200"
                            title="حذف"
                          >
                            <FaTrash className="text-sm" />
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

      <ConfirmModal
        isOpen={isModalOpen}
        message={isBulkDelete
          ? `آیا از حذف ${selectedUserIds.size} کاربر انتخاب شده اطمینان دارید؟ این عمل غیرقابل بازگشت است.`
          : "آیا از حذف این کاربر اطمینان دارید؟ این عمل غیرقابل بازگشت است."}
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