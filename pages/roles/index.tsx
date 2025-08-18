import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminLayout from "../../layout/AdminLayout";
import { FaPlus, FaEdit, FaTrash } from "react-icons/fa";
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

  // --- FETCH ROLES ---
  const fetchRoles = async () => {
    try {
      const res = await fetch("/api/roles/index1");
      if (!res.ok) throw new Error("Failed to fetch roles");
      const data = await res.json();
      const hidden = getHiddenRoleIds();
      const visibleRoles = data.filter((role: Role) => !hidden.includes(role.id));
      setRoles(visibleRoles);
    } catch (err) {
      console.error("Error loading roles:", err);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredRoles([]);
      return;
    }
    const matches = roles.filter(role =>
      role.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredRoles(matches);
  }, [searchTerm, roles]);

  // --- DELETE ROLE ---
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

  // --- DELETE MULTIPLE ROLES ---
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

  const displayedRoles = filteredRoles.length > 0 ? filteredRoles : roles;
  const allSelected = selectedRoles.length > 0 && selectedRoles.length === displayedRoles.length;
  const someSelected = selectedRoles.length > 0 && selectedRoles.length < displayedRoles.length;

  const getHiddenRoleIds = (): string[] => {
    if (typeof window === "undefined") return [];
    return JSON.parse(localStorage.getItem("hiddenRoles") || "[]");
  };

  // --- ADD ROLE ---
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
    const newRole: Role = await res.json(); // API نقش جدید را برمی‌گرداند

    // اضافه کردن نقش جدید به ابتدای جدول
    setRoles(prevRoles => [newRole, ...prevRoles]);
    setNewRoleName("");
  } catch (error) {
    console.error(error);
  } finally {
    setLoading(false);
  }
};


  // --- UPDATE ROLE IN STATE (بدون تغییر جایگاه) ---
  const updateRoleInState = (updatedRole: Role) => {
    setRoles(prevRoles =>
      prevRoles.map(role =>
        role.id === updatedRole.id ? updatedRole : role
      )
    );
  };

  return (
    <AdminLayout>
      <div>
        {/* Header */}
        <div className="flex justify-between mb-10 border-b-4 border-gray-200 pb-6">
          <h1 className="font-semibold">مدیریت نقش‌ها</h1>
          <div className="flex justify-end w-1/3 gap-3">
            <input
              type="text"
              placeholder="جستجو..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-1/2 bg-gray-100 p-2 border rounded-md shadow-sm text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            
            <button
              onClick={() => router.push("/roles/add")}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
            >
              <FaPlus /> افزودن نقش جدید
            </button>
          </div>
        </div>

        {/* Bulk delete */}
        {selectedRoles.length > 0 && (
          <div className="flex items-center gap-3 mb-4">
            <button
              className="px-4 py-1 rounded text-white bg-red-600 hover:bg-red-700"
              onClick={() => setIsDeleteMultipleModalOpen(true)}
            >
              حذف انتخاب شده‌ها
            </button>
            <span className="text-sm text-gray-600">{selectedRoles.length} نقش انتخاب شده است</span>
          </div>
        )}

        {/* Table */}
        <div className="overflow-hidden rounded-xl border bg-white">
          <div className="min-w-[600px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableCell isHeader className="px-5 py-4 text-center border">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      ref={input => { if (input) input.indeterminate = someSelected; }}
                      onChange={toggleSelectAll}
                    />
                  </TableCell>
                  <TableCell isHeader className="px-5 py-4 text-center border">تصویر</TableCell>
                  <TableCell isHeader className="px-5 py-4 text-center border">عنوان</TableCell>
                  <TableCell isHeader className="px-5 py-4 text-center border">عملیات</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayedRoles.map(role => (
                  <TableRow key={role.id}>
                    <TableCell className="px-5 py-4 border text-center">
                      <input
                        type="checkbox"
                        checked={selectedRoles.includes(role.id)}
                        onChange={() => toggleRoleSelection(role.id)}
                      />
                    </TableCell>
                    <TableCell className="px-5 py-4 border text-center">
                      {role.imageUrl ? (
                        <Image
                          src={role.imageUrl}
                          alt={`تصویر نقش ${role.name}`}
                          width={70}
                          height={70}
                          className="rounded object-cover mx-auto block"
                        />
                      ) : <span className="text-gray-400">بدون تصویر</span>}
                    </TableCell>
                    <TableCell className="px-5 py-4 border text-center">{role.name}</TableCell>
                    <TableCell className="px-5 py-4 border text-center">
                      <div className="flex justify-evenly gap-3">
                        <button onClick={() => router.push(`/roles/edit/${role.id}`)} className="text-blue-600 hover:underline flex items-center gap-1">
                          <FaEdit /> ویرایش
                        </button>
                        <button onClick={() => { setDeleteId(role.id); setIsModalOpen(true); }} className="text-red-600 hover:underline flex items-center gap-1">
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

        {/* Modals */}
        <ConfirmModal
          isOpen={isModalOpen}
          message="آیا مطمئن هستید که می‌خواهید این نقش را حذف کنید؟"
          onConfirm={deleteRole}
          onCancel={() => { setIsModalOpen(false); setDeleteId(null); }}
        />

        <ConfirmModal
          isOpen={isDeleteMultipleModalOpen}
          message={`آیا مطمئن هستید که می‌خواهید ${selectedRoles.length} نقش انتخاب شده را حذف کنید؟`}
          onConfirm={deleteMultipleRoles}
          onCancel={() => setIsDeleteMultipleModalOpen(false)}
        />
      </div>
    </AdminLayout>
  );
}
