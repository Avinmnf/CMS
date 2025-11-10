"use client";

import { useEffect, useState } from "react";
import AdminLayout from "../layout/AdminLayout";
import ComponentCard from "../components/common/ComponentCard";
import Label from "../components/form/Label";
import Input from "../components/form/input/InputField";
import {
  DragDropContext,
  Draggable,
  Droppable,
  DropResult,
} from "@hello-pangea/dnd";
import ConfirmModal from "@/components/ui/ConfirmModal";

type MenuItem = {
  id: string;
  title: string;
  link?: string | null;
  priority: number;
  parent?: { id: string; title: string } | null;
};

export default function MenuManager() {
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [newLink, setNewLink] = useState("");
  const [newParentId, setNewParentId] = useState<string | null>(null);
  const [newPriority, setNewPriority] = useState<number>(1);
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [editMenu, setEditMenu] = useState<MenuItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editLink, setEditLink] = useState("");
  const [editParentId, setEditParentId] = useState<string | null>(null);
  const [editPriority, setEditPriority] = useState<number>(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const fetchMenus = async () => {
    try {
      const res = await fetch("/api/menus");
      const data = await res.json();
      setMenus(data.menus || []);
    } catch (error) {
      console.error(error);
      setStatus("❌ خطا در بارگذاری منوها");
    }
  };

  useEffect(() => {
    fetchMenus();
  }, []);

  const handleAddMenu = async () => {
    if (!newTitle.trim() || newPriority < 1) {
      setStatus("عنوان و اولویت صحیح الزامی است.");
      return;
    }
    setSaving(true);
    setStatus("");

    try {
      let updatedMenus: MenuItem[] = [];

      if (newParentId) {
        updatedMenus = menus.map((m) =>
          m.parent?.id === newParentId && m.priority >= newPriority
            ? { ...m, priority: m.priority + 1 }
            : m
        );
      } else {
        updatedMenus = menus.map((m) =>
          !m.parent && m.priority >= newPriority
            ? { ...m, priority: m.priority + 1 }
            : m
        );
      }

      setMenus(updatedMenus);

      const res = await fetch("/api/menus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          link: newLink.trim() || null,
          priority: newPriority,
          parentId: newParentId,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "خطا در افزودن منو");

      setMenus((prev) =>
        [...prev, data.createMenu].sort((a, b) => a.priority - b.priority)
      );

      setNewTitle("");
      setNewLink("");
      setNewParentId(null);
      setNewPriority(1);
      setStatus("✅ منو با موفقیت اضافه شد.");
    } catch (error: any) {
      console.error(error);
      setStatus(`❌ ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = (id: string) => {
    setDeleteId(id);
    setIsModalOpen(true);
  };

  const deleteMenu = async () => {
    if (!deleteId) return;
    setSaving(true);
    setStatus("");

    try {
      const res = await fetch("/api/menus", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deleteId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "خطا در حذف منو");

      setMenus((prev) => prev.filter((m) => m.id !== deleteId));
      setStatus("✅ منو با موفقیت حذف شد.");
    } catch (error: any) {
      console.error(error);
      setStatus(`❌ ${error.message}`);
    } finally {
      setIsModalOpen(false);
      setDeleteId(null);
      setSaving(false);
    }
  };

  const handleEditClick = (menu: MenuItem) => {
    setEditMenu(menu);
    setEditTitle(menu.title);
    setEditLink(menu.link || "");
    setEditParentId(menu.parent?.id || null);
    setEditPriority(menu.priority);
  };

  const handleSaveEdit = async () => {
    if (!editMenu || editPriority < 1) {
      setStatus("عنوان و اولویت صحیح الزامی است.");
      return;
    }
    setSaving(true);
    setStatus("");

    try {
      let updatedMenus: MenuItem[] = [];

      if (editParentId) {
        updatedMenus = menus.map((m) => {
          if (m.id === editMenu.id) return m;
          if (m.parent?.id === editParentId && m.priority >= editPriority) {
            return { ...m, priority: m.priority + 1 };
          }
          return m;
        });
      } else {
        updatedMenus = menus.map((m) => {
          if (m.id === editMenu.id) return m;
          if (!m.parent && m.priority >= editPriority) {
            return { ...m, priority: m.priority + 1 };
          }
          return m;
        });
      }

      setMenus(updatedMenus);

      const res = await fetch("/api/menus", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editMenu.id,
          title: editTitle.trim(),
          link: editLink.trim() || null,
          priority: editPriority,
          parentId: editParentId,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "خطا در ویرایش منو");

      setMenus((prev) =>
        prev
          .map((m) => (m.id === editMenu.id ? data.updateMenu : m))
          .sort((a, b) => a.priority - b.priority)
      );
      setEditMenu(null);
      setStatus("✅ ویرایش منو با موفقیت انجام شد.");
    } catch (error: any) {
      console.error(error);
      setStatus(`❌ ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDragEnd = async (result: DropResult) => {
    if (!result.destination) return;

    const mainMenus = menus.filter((m) => !m.parent);
    const otherMenus = menus.filter((m) => m.parent);

    const reordered = Array.from(mainMenus);
    const [moved] = reordered.splice(result.source.index, 1);
    reordered.splice(result.destination.index, 0, moved);

    const updated = reordered.map((m, i) => ({ ...m, priority: i + 1 }));
    setMenus([...updated, ...otherMenus]);

    try {
      await Promise.all(
        updated.map((m) =>
          fetch("/api/menus", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: m.id, title: m.title, priority: m.priority }),
          })
        )
      );
      setStatus("✅ ترتیب منوها به‌روزرسانی شد.");
    } catch (error: any) {
      console.error(error);
      setStatus(`❌ خطا در تغییر ترتیب: ${error.message}`);
    }
  };

  const mainMenus = menus.filter((m) => !m.parent);
  const subMenus = (parentId: string) => menus.filter((m) => m.parent?.id === parentId);

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-50/30 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-900">مدیریت منوها</h1>
            <p className="text-gray-600 mt-2">سازماندهی و ساخت منو وبسایت</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Add Menu Card */}
            <ComponentCard 
              title="افزودن منو جدید" 
              className="bg-white border-0 shadow-sm rounded-xl"
            >
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">
                    عنوان منو
                  </Label>
                  <Input 
                    value={newTitle} 
                    onChange={(e) => setNewTitle(e.target.value)} 
                    disabled={saving}
                    placeholder="عنوان منو را وارد کنید"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  />
                </div>
                
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">
                    لینک
                  </Label>
                  <Input 
                    value={newLink} 
                    onChange={(e) => setNewLink(e.target.value)} 
                    disabled={saving}
                    placeholder="لینک منو (اختیاری)"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">
                      اولویت
                    </Label>
                    <Input 
                      type="number" 
                      value={newPriority} 
                      onChange={(e) => setNewPriority(parseInt(e.target.value) || 1)} 
                      disabled={saving}
                      min="1"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>
                  
                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">
                      والد
                    </Label>
                    <select 
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white"
                      value={newParentId || ""} 
                      onChange={(e) => setNewParentId(e.target.value || null)} 
                      disabled={saving}
                    >
                      <option value="">فهرست اصلی</option>
                      {mainMenus.map((menu) => (
                        <option key={menu.id} value={menu.id}>{menu.title}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <button 
                  onClick={handleAddMenu} 
                  disabled={saving || !newTitle.trim()}
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-lg hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-medium shadow-sm"
                >
                  {saving ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      در حال ذخیره...
                    </span>
                  ) : (
                    "ذخیره منو"
                  )}
                </button>

                {status && (
                  <div className={`p-3 rounded-lg text-sm font-medium ${
                    status.includes('✅') 
                      ? 'bg-green-50 text-green-700 border border-green-200' 
                      : 'bg-red-50 text-red-700 border border-red-200'
                  }`}>
                    {status}
                  </div>
                )}
              </div>
            </ComponentCard>

            {/* Menu List Card */}
            <ComponentCard 
              title="لیست منوها" 
              className="bg-white border-0 shadow-sm rounded-xl"
            >
              <div className="space-y-3">
                <DragDropContext onDragEnd={handleDragEnd}>
                  <Droppable droppableId="menu-list">
                    {(provided) => (
                      <ul 
                        {...provided.droppableProps} 
                        ref={provided.innerRef} 
                        className="space-y-2"
                      >
                        {mainMenus.length === 0 ? (
                          <div className="text-center py-8 text-gray-500">
                            <div className="text-4xl mb-2">📋</div>
                            <p>هنوز منویی ایجاد نشده است</p>
                          </div>
                        ) : (
                          mainMenus.map((menu, index) => (
                            <Draggable key={menu.id} draggableId={menu.id} index={index}>
                              {(provided, snapshot) => (
                                <li 
                                  ref={provided.innerRef} 
                                  {...provided.draggableProps}
                                  className={`
                                    border border-gray-200 rounded-lg transition-all duration-200
                                    ${snapshot.isDragging 
                                      ? 'bg-blue-50 border-blue-300 shadow-lg transform rotate-2' 
                                      : 'bg-white hover:bg-gray-50 hover:shadow-sm'
                                    }
                                  `}
                                >
                                  <div className="p-4">
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-3">
                                        <div 
                                          {...provided.dragHandleProps}
                                          className="cursor-grab text-gray-400 hover:text-gray-600 transition-colors p-1 rounded"
                                        >
                                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
                                          </svg>
                                        </div>
                                        <div>
                                          <h3 className="font-medium text-gray-900">{menu.title}</h3>
                                          {menu.link && (
                                            <p className="text-sm text-gray-500 mt-1">{menu.link}</p>
                                          )}
                                        </div>
                                      </div>
                                      
                                      <div className="flex items-center gap-2">
                                        <span className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-full font-medium">
                                          اولویت: {menu.priority}
                                        </span>
                                        <div className="flex gap-1">
                                          <button 
                                            onClick={() => handleEditClick(menu)}
                                            className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                            title="ویرایش"
                                          >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                          </button>
                                          <button 
                                            onClick={() => handleDeleteClick(menu.id)}
                                            className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                            title="حذف"
                                          >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                          </button>
                                        </div>
                                      </div>
                                    </div>

                                    {/* Submenus */}
                                    {subMenus(menu.id).length > 0 && (
                                      <div className="mt-3 ml-8 border-l-2 border-gray-200 pl-4 space-y-2">
                                        {subMenus(menu.id).map((sub) => (
                                          <div 
                                            key={sub.id} 
                                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100"
                                          >
                                            <div className="flex items-center gap-2">
                                              <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                                              <span className="font-medium text-gray-700">{sub.title}</span>
                                              {sub.link && (
                                                <span className="text-sm text-gray-500">({sub.link})</span>
                                              )}
                                            </div>
                                            <div className="flex items-center gap-2">
                                              <span className="px-2 py-1 text-xs bg-gray-200 text-gray-700 rounded-full">
                                                اولویت: {sub.priority}
                                              </span>
                                              <div className="flex gap-1">
                                                <button 
                                                  onClick={() => handleEditClick(sub)}
                                                  className="p-1 text-gray-500 hover:text-blue-600 transition-colors"
                                                >
                                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                  </svg>
                                                </button>
                                                <button 
                                                  onClick={() => handleDeleteClick(sub.id)}
                                                  className="p-1 text-gray-500 hover:text-red-600 transition-colors"
                                                >
                                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                  </svg>
                                                </button>
                                              </div>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </li>
                              )}
                            </Draggable>
                          ))
                        )}
                        {provided.placeholder}
                      </ul>
                    )}
                  </Droppable>
                </DragDropContext>

                {mainMenus.length > 0 && (
                  <div className="pt-4 border-t border-gray-200">
                    <p className="text-xs text-gray-500 text-center">
                      برای تغییر ترتیب، منوها را با آیکون ☰ بکشید و رها کنید
                    </p>
                  </div>
                )}
              </div>
            </ComponentCard>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editMenu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm transition-opacity">
          <div 
            className="bg-white rounded-2xl shadow-xl max-w-md w-full mx-4 transform transition-all"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-gray-900">ویرایش منو</h3>
                <button 
                  onClick={() => setEditMenu(null)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500 hover:text-gray-700"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">
                    عنوان منو
                  </Label>
                  <Input 
                    value={editTitle} 
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  />
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">
                    لینک
                  </Label>
                  <Input 
                    value={editLink} 
                    onChange={(e) => setEditLink(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">
                      اولویت
                    </Label>
                    <Input 
                      type="number" 
                      value={editPriority} 
                      onChange={(e) => setEditPriority(parseInt(e.target.value) || 1)}
                      min="1"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">
                      والد
                    </Label>
                    <select 
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white"
                      value={editParentId || ""} 
                      onChange={(e) => setEditParentId(e.target.value || null)}
                    >
                      <option value="">فهرست اصلی</option>
                      {mainMenus.map((m) => 
                        m.id !== editMenu.id && (
                          <option key={m.id} value={m.id}>{m.title}</option>
                        )
                      )}
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button 
                    onClick={() => setEditMenu(null)}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                  >
                    انصراف
                  </button>
                  <button 
                    onClick={handleSaveEdit}
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                  >
                    ذخیره تغییرات
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={isModalOpen}
        message="آیا از حذف این منو مطمئن هستید؟"
        onConfirm={deleteMenu}
        onCancel={() => {
          setIsModalOpen(false);
          setDeleteId(null);
        }}
      />
    </AdminLayout>
  );
}