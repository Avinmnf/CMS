import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminLayout from "../../layout/AdminLayout";
import { FaPlus, FaEdit, FaTrash, FaSearch, FaFilter, FaImage, FaUsers } from "react-icons/fa";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Image from "next/image";

type Role = {
  id: string;
  name: string;
  imageUrl?: string;
  createdAt?: string;
  userCount?: number;
};

export default function RolesTable() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [isDeleteMultipleModalOpen, setIsDeleteMultipleModalOpen] = useState(false);
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredRoles, setFilteredRoles] = useState<Role[]>([]);
  const [newRoleName, setNewRoleName] = useState("");
  const [loading, setLoading] = useState(false);
  const [sortField, setSortField] = useState<"name" | "createdAt" | "userCount">("createdAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // Fetch roles
const fetchRoles = async () => {
  setLoading(true);
  try {
    const res = await fetch("/api/roles/index1");
    if (!res.ok) throw new Error("Failed to fetch roles");
    const data = await res.json();

    // Fetch users to count them per role
    const usersRes = await fetch("/api/users"); // Make sure this route returns users with their role info
    const usersData = await usersRes.json();

    // Count how many users are associated with each role
    const roleUserCounts: Record<string, number> = {};
    usersData.forEach((user: any) => {
      if (user.role && user.role.id) {
        roleUserCounts[user.role.id] = (roleUserCounts[user.role.id] || 0) + 1;
      }
    });

    const hidden = getHiddenRoleIds();
    const visibleRoles = data.filter((role: Role) => !hidden.includes(role.id));

    // Attach userCount to each role
    const rolesWithCounts = visibleRoles.map((role: Role) => ({
      ...role,
      userCount: roleUserCounts[role.id] || 0,
    }));

    // Sort newest first by date
    const sortedRoles = rolesWithCounts.sort(
      (a: Role, b: Role) =>
        new Date(b.createdAt || "").getTime() - new Date(a.createdAt || "").getTime()
    );

    setRoles(sortedRoles);
  } catch (err) {
    console.error("Error loading roles:", err);
  } finally {
    setLoading(false);
  }
};


  useEffect(() => {
    fetchRoles();
  }, []);

  // Filter and sort roles
  useEffect(() => {
    let result = roles;
    
    // Apply search filter
    if (searchTerm.trim()) {
      result = result.filter(role =>
        role.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Apply sorting
    result = result.sort((a, b) => {
      let aValue: any = a[sortField];
      let bValue: any = b[sortField];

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

    setFilteredRoles(result);
  }, [searchTerm, roles, sortField, sortDirection]);

  // Delete role
  const deleteRole = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch("/api/roles/index1", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deleteId }),
      });
      if (!res.ok) throw new Error("Failed to delete role");
      setRoles(prev => prev.filter(role => role.id !== deleteId));
      setSelectedRoles(prev => prev.filter(id => id !== deleteId));
    } catch (error) {
      console.error("Error deleting role:", error);
    } finally {
      setIsModalOpen(false);
      setDeleteId(null);
    }
  };

  // Delete multiple roles
  const deleteMultipleRoles = async () => {
    if (selectedRoles.length === 0) return;
    try {
      await Promise.all(selectedRoles.map(id =>
        fetch("/api/roles/index1", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id }),
        })
      ));
      setRoles(prev => prev.filter(role => !selectedRoles.includes(role.id)));
      setSelectedRoles([]);
    } catch (error) {
      console.error("Error deleting roles:", error);
    } finally {
      setIsDeleteMultipleModalOpen(false);
    }
  };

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

  const displayedRoles = filteredRoles;
  const allSelected = selectedRoles.length > 0 && selectedRoles.length === displayedRoles.length;
  const someSelected = selectedRoles.length > 0 && selectedRoles.length < displayedRoles.length;

  const getHiddenRoleIds = (): string[] => {
    if (typeof window === "undefined") return [];
    return JSON.parse(localStorage.getItem("hiddenRoles") || "[]");
  };

  // Add role
  const handleAddRole = async () => {
    if (!newRoleName.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/roles/index1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newRoleName }),
      });

      if (!res.ok) throw new Error("Failed to add role");
      const newRole: Role = await res.json();

      setRoles(prevRoles => [newRole, ...prevRoles]);
      setNewRoleName("");
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field: "name" | "createdAt" | "userCount") => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortableHeader = ({ field, children }: { field: "name" | "createdAt" | "userCount"; children: React.ReactNode }) => (
    <div 
      className="flex items-center justify-center gap-2 cursor-pointer hover:text-gray-900 transition-colors"
      onClick={() => handleSort(field)}
    >
      {children}
      <FaSearch className={`text-gray-400 text-xs ${sortField === field ? "text-blue-500" : ""}`} />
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
                <h1 className="text-2xl font-bold text-gray-900">مدیریت نقش‌ها</h1>
                <p className="mt-2 text-sm text-gray-600">
                  مدیریت و سازماندهی نقش‌های کاربری سیستم
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                {selectedRoles.length > 0 && (
                  <button
                    onClick={() => setIsDeleteMultipleModalOpen(true)}
                    className="flex items-center justify-center gap-2 bg-red-500 text-white px-6 py-3 rounded-xl shadow-sm hover:bg-red-600 transition-all duration-200 font-medium"
                  >
                    <FaTrash className="text-sm" />
                    حذف {selectedRoles.length} نقش
                  </button>
                )}

                <button
                  onClick={() => router.push("/roles/add")}
                  className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-xl shadow-sm hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium"
                >
                  <FaPlus className="text-sm" />
                  افزودن نقش جدید
                </button>
              </div>
            </div>
          </div>

          {/* Search Section */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1 relative">
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                  <FaSearch />
                </div>
                <input
                  type="text"
                  placeholder="جستجو بر اساس نام نقش..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pr-10 pl-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                />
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
                    {displayedRoles.length} نقش
                  </span>
                  {selectedRoles.length > 0 && (
                    <span className="text-sm text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                      {selectedRoles.length} مورد انتخاب شده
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
                        checked={allSelected}
                        ref={input => { if (input) input.indeterminate = someSelected; }}
                        onChange={toggleSelectAll}
                        className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                      />
                    </TableCell>
                    <TableCell isHeader className="px-6 py-4 text-center font-semibold text-gray-700">
                      <div className="flex items-center justify-center gap-2">
                        <FaImage className="text-gray-400 text-sm" />
                        تصویر
                      </div>
                    </TableCell>
                    <TableCell isHeader className="px-6 py-4 text-center font-semibold text-gray-700">
                      <SortableHeader field="name">
                        نام نقش
                      </SortableHeader>
                    </TableCell>
                    <TableCell isHeader className="px-6 py-4 text-center font-semibold text-gray-700">
                      <SortableHeader field="userCount">
                        <div className="flex items-center justify-center gap-2">
                          <FaUsers className="text-gray-400 text-sm" />
                          تعداد کاربران
                        </div>
                      </SortableHeader>
                    </TableCell>

                    <TableCell isHeader className="px-6 py-4 text-center font-semibold text-gray-700">
                      عملیات
                    </TableCell>
                  </TableRow>
                </TableHeader>

                <TableBody className="divide-y divide-gray-100">
                  {loading ? (
                    <TableRow>
                      <TableCell className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center gap-3">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                          <span className="text-gray-500">در حال بارگذاری نقش‌ها...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : displayedRoles.length === 0 ? (
                    <TableRow>
                      <TableCell className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center gap-3 text-gray-500">
                          <FaUsers className="text-3xl opacity-50" />
                          <span className="text-lg">نقشی یافت نشد</span>
                          {searchTerm && (
                            <button
                              onClick={() => setSearchTerm("")}
                              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                            >
                              پاک کردن جستجو
                            </button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : displayedRoles.map(role => (
                    <TableRow 
                      key={role.id} 
                      className="hover:bg-gray-50/50 transition-colors duration-150 border-b border-gray-100 last:border-b-0"
                    >
                      <TableCell className="px-6 py-4 text-center">
                        <input
                          type="checkbox"
                          checked={selectedRoles.includes(role.id)}
                          onChange={() => toggleRoleSelection(role.id)}
                          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                        />
                      </TableCell>
                      <TableCell className="px-6 py-4 text-center">
                        <div className="flex justify-center">
                          {role.imageUrl ? (
                            <Image
                              src={role.imageUrl}
                              alt={`تصویر نقش ${role.name}`}
                              width={50}
                              height={50}
                              className="rounded-lg object-cover border-2 border-white shadow-sm"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center border-2 border-white shadow-sm">
                              <FaUsers className="text-gray-400 text-lg" />
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-6 py-4 text-center">
                        <div className="font-medium text-gray-900">{role.name}</div>
                      </TableCell>
                      <TableCell className="px-6 py-4 text-center">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-200">
                          {role.userCount || 0}
                        </span>
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <div className="flex items-center justify-center gap-3">
                          <button 
                            onClick={() => router.push(`/roles/edit/${role.id}`)}
                            className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 p-2 rounded-lg hover:bg-blue-50 transition-all duration-200"
                            title="ویرایش"
                          >
                            <FaEdit className="text-sm" />
                          </button>
                          <button
                            onClick={() => { setDeleteId(role.id); setIsModalOpen(true); }}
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

      {/* Modals */}
      <ConfirmModal
        isOpen={isModalOpen}
        message="آیا از حذف این نقش اطمینان دارید؟ این عمل غیرقابل بازگشت است."
        onConfirm={deleteRole}
        onCancel={() => { setIsModalOpen(false); setDeleteId(null); }}
      />

      <ConfirmModal
        isOpen={isDeleteMultipleModalOpen}
        message={`آیا از حذف ${selectedRoles.length} نقش انتخاب شده اطمینان دارید؟ این عمل غیرقابل بازگشت است.`}
        onConfirm={deleteMultipleRoles}
        onCancel={() => setIsDeleteMultipleModalOpen(false)}
      />
    </AdminLayout>
  );
}