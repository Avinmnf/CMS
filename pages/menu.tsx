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
      const oldParentId = editMenu.parent?.id || null;
      const oldPriority = editMenu.priority;

      let updatedMenus = menus.map((m) => {
        if (m.id === editMenu.id) return m;

        const mParentId = m.parent?.id || null;

        if (mParentId === editParentId) {
          if (oldParentId === editParentId) {
            if (oldPriority < editPriority) {
              if (m.priority > oldPriority && m.priority <= editPriority) {
                return { ...m, priority: m.priority - 1 };
              }
            } else if (oldPriority > editPriority) {
              if (m.priority >= editPriority && m.priority < oldPriority) {
                return { ...m, priority: m.priority + 1 };
              }
            }
          } else {
            if (m.priority >= editPriority) {
              return { ...m, priority: m.priority + 1 };
            }
          }
        }

        return m;
      });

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
          .sort((a, b) =>
            (a.parent?.id || null) === (b.parent?.id || null)
              ? a.priority - b.priority
              : 0
          )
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
      <div className="p-8 flex flex-col md:flex-row gap-8 max-w-7xl mx-auto">
        {/* فرم افزودن منو */}
        <div className="md:w-1/2">
          <ComponentCard title="افزودن منو" className="font-shabnam text-xl">
            <div className="space-y-6">
              <div>
                <Label className="font-shabnam text-xl">عنوان منو</Label>
                <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} disabled={saving} />
              </div>
              <div>
                <Label className="font-shabnam text-xl">لینک</Label>
                <Input value={newLink} onChange={(e) => setNewLink(e.target.value)} disabled={saving} />
              </div>
              <div>
                <Label className="font-shabnam text-xl">اولویت</Label>
                <Input
                  type="number"
                  value={newPriority}
                  onChange={(e) => setNewPriority(parseInt(e.target.value) || 1)}
                  disabled={saving}
                />
              </div>
              <div>
                <Label className="font-shabnam text-xl">انتخاب فهرست</Label>
                <select
                  className="w-full border rounded px-3 py-2"
                  value={newParentId || ""}
                  onChange={(e) => setNewParentId(e.target.value || null)}
                  disabled={saving}
                >
                  <option value="">فهرست اصلی</option>
                  {mainMenus.map((menu) => (
                    <option key={menu.id} value={menu.id}>
                      {menu.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <button
                  onClick={handleAddMenu}
                  disabled={saving}
                  className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? "در حال ذخیره..." : "ذخیره منو"}
                </button>
              </div>
              {status && <p className="mt-4 text-center text-sm">{status}</p>}
            </div>
          </ComponentCard>
        </div>

        {/* لیست منوها */}
        <div className="md:w-1/2">
          <ComponentCard title="لیست منوها">
            <DragDropContext onDragEnd={handleDragEnd}>
              <Droppable droppableId="menu-list">
                {(provided) => (
                  <ul {...provided.droppableProps} ref={provided.innerRef} className="space-y-2">
                    {mainMenus.map((menu, index) => (
                      <Draggable key={menu.id} draggableId={menu.id} index={index}>
                        {(provided) => (
                          <li
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className="border p-2 rounded bg-white shadow flex flex-col"
                          >
                            <div className="flex justify-between items-center">
                              <div className="flex items-center gap-2">
                                <span className="cursor-grab">☰</span>
                                <strong>{menu.title}</strong>
                                <span className="ml-2 px-2 py-0.5 text-xs rounded bg-gray-100 text-gray-600">
                                  اولویت: {menu.priority}
                                </span>
                              </div>
                              <div className="flex gap-2">
                                <button onClick={() => handleEditClick(menu)} className="text-blue-600 hover:text-blue-800 text-sm">
                                  ویرایش
                                </button>
                                <button onClick={() => handleDeleteClick(menu.id)} className="text-red-600 hover:text-red-800 text-sm">
                                  حذف
                                </button>
                              </div>
                            </div>
                            {subMenus(menu.id).length > 0 && (
                              <ul className="ml-6 mt-2 space-y-1 border-l-2 border-gray-300 pl-3">
                                {subMenus(menu.id).map((sub) => (
                                  <li key={sub.id} className="flex justify-between items-center text-sm bg-gray-100 p-1 rounded">
                                    <div>
                                      <strong>{sub.title}</strong>
                                      <span className="ml-2 px-1 py-0.5 text-xs rounded bg-gray-200 text-gray-700">
                                        اولویت: {sub.priority}
                                      </span>
                                    </div>
                                    <div className="flex gap-2">
                                      <button onClick={() => handleEditClick(sub)} className="text-blue-600 hover:text-blue-800 text-xs">
                                        ویرایش
                                      </button>
                                      <button onClick={() => handleDeleteClick(sub.id)} className="text-red-600 hover:text-red-800 text-xs">
                                        حذف
                                      </button>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </li>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </ul>
                )}
              </Droppable>
            </DragDropContext>
          </ComponentCard>
        </div>
      </div>

      {/* فرم ویرایش */}
      {editMenu && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
          onClick={() => setEditMenu(null)}
        >
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6 relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setEditMenu(null)} className="absolute top-2 left-2 text-gray-600 hover:text-red-600 text-xl">×</button>
            <h3 className="text-lg font-bold mb-4">ویرایش منو: {editMenu.title}</h3>
            <div className="space-y-4">
              <div>
                <Label className="font-shabnam">عنوان منو</Label>
                <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
              </div>
              <div>
                <Label className="font-shabnam">لینک</Label>
                <Input value={editLink} onChange={(e) => setEditLink(e.target.value)} />
              </div>
              <div>
                <Label className="font-shabnam">اولویت</Label>
                <Input
                  type="number"
                  value={editPriority}
                  onChange={(e) => setEditPriority(parseInt(e.target.value) || 1)}
                />
              </div>
              <div>
                <Label className="font-shabnam">والد</Label>
                <select
                  className="w-full border rounded px-3 py-2"
                  value={editParentId || ""}
                  onChange={(e) => setEditParentId(e.target.value || null)}
                >
                  <option value="">فهرست اصلی</option>
                  {mainMenus
                    .filter((m) => m.id !== editMenu.id)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                </select>
              </div>
              <button onClick={handleSaveEdit} className="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700">
                ذخیره تغییرات
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ConfirmModal */}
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
