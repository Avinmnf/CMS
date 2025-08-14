"use client";

import { useEffect, useState } from "react";
import { GraphQLClient, gql } from "graphql-request";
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
import ConfirmModal from '@/components/ui/ConfirmModal';

const endpoint = process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

// GraphQL Queries & Mutations (بدون تغییر)
const GET_MENUS_QUERY = gql`
  query {
    menus(orderBy: { priority: asc }) {
      id
      title
      link
      priority
      parent {
        id
        title
      }
    }
  }
`;

const ADD_MENU_MUTATION = gql`
  mutation AddMenu($data: MenuCreateInput!) {
    createMenu(data: $data) {
      id
      title
      link
      priority
      parent {
        id
        title
      }
    }
  }
`;

const DELETE_MENU_MUTATION = gql`
  mutation DeleteMenu($id: ID!) {
    deleteMenu(where: { id: $id }) {
      id
    }
  }
`;

const UPDATE_MENU_MUTATION = gql`
  mutation UpdateMenu($id: ID!, $data: MenuUpdateInput!) {
    updateMenu(where: { id: $id }, data: $data) {
      id
      title
      link
      priority
      parent {
        id
        title
      }
    }
  }
`;

type MenuItem = {
  id: string;
  title: string;
  link?: string | null;
  priority: number;
  parent?: {
    id: string;
    title: string;
  } | null;
};

type GetMenusResponse = {
  menus: MenuItem[];
};

type AddMenuResponse = {
  createMenu: MenuItem;
};

export default function AddMenuWithParent() {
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


  // ✅ Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const client = new GraphQLClient(endpoint);

  const fetchMenus = async () => {
    try {
      const data = await client.request<GetMenusResponse>(GET_MENUS_QUERY);
      setMenus(data.menus);
    } catch (error) {
      console.error("Error fetching menus:", error);
      setStatus("❌ خطا در بارگذاری منوها");
    }
  };

  useEffect(() => {
    fetchMenus();
  }, []);

const handleAddMenu = async () => {
  if (!newTitle.trim()) {
    setStatus("لطفاً عنوان منو را وارد کنید.");
    return;
  }
  if (newPriority < 1) {
    setStatus("اولویت باید عددی بزرگتر یا مساوی یک باشد.");
    return;
  }
  setSaving(true);
  setStatus("");

  try {
    // 1. افزایش اولویت منوهایی که اولویت‌شون >= newPriority هست
    const menusToUpdate = menus.filter(
      (m) => (m.parent?.id || null) === newParentId && m.priority >= newPriority
    );

    await Promise.all(
      menusToUpdate.map((menu) =>
        client.request(UPDATE_MENU_MUTATION, {
          id: menu.id,
          data: { priority: menu.priority + 1 },
        })
      )
    );

    // 2. اضافه کردن منوی جدید با اولویت مورد نظر
    const res = await client.request<AddMenuResponse>(ADD_MENU_MUTATION, {
      data: {
        title: newTitle.trim(),
        priority: newPriority,
        parent: newParentId ? { connect: { id: newParentId } } : null,
        ...(newLink.trim() ? { link: newLink.trim() } : {}),
      },
    });

    // 3. به‌روزرسانی state برای نمایش فوری
    const updatedMenus = menus.map((menu) => {
      if (
        (menu.parent?.id || null) === newParentId &&
        menu.priority >= newPriority
      ) {
        return { ...menu, priority: menu.priority + 1 };
      }
      return menu;
    });

    const newMenu: MenuItem = {
      id: res.createMenu.id,
      title: res.createMenu.title,
      link: res.createMenu.link || null,
      priority: newPriority,
      parent: res.createMenu.parent || null,
    };

    setMenus([...updatedMenus, newMenu].sort((a, b) => a.priority - b.priority));

    setNewTitle("");
    setNewLink("");
    setNewParentId(null);
    setNewPriority(1);
    setStatus("✅ منو با موفقیت اضافه شد.");
  } catch (error: any) {
    console.error("Add menu error:", error);
    setStatus(`❌ خطا در افزودن منو: ${error.message}`);
  } finally {
    setSaving(false);
  }
};



  // ✅ Show ConfirmModal
  const handleDeleteClick = (id: string) => {
    setDeleteId(id);
    setIsModalOpen(true);
  };

  // ✅ Confirm delete
const deleteMenu = async () => {
  if (!deleteId) return;

  setSaving(true);
  setStatus("");

  try {
    // 1. پیدا کردن منوی مورد نظر برای حذف (از state فعلی)
    const menuToDelete = menus.find(m => m.id === deleteId);
    if (!menuToDelete) {
      setStatus("❌ منو پیدا نشد.");
      setIsModalOpen(false);
      setDeleteId(null);
      setSaving(false);
      return;
    }

    const parentId = menuToDelete.parent?.id || null;
    const deletedPriority = menuToDelete.priority;

    // 2. حذف منو در سرور
    await client.request(DELETE_MENU_MUTATION, { id: deleteId });

    // 3. پیدا کردن منوهای با اولویت بزرگتر از منوی حذف شده و همان والد
    const affectedMenus = menus.filter(
      (m) => (m.parent?.id || null) === parentId && m.priority > deletedPriority
    );

    // 4. کاهش اولویت آن‌ها در سرور
    await Promise.all(
      affectedMenus.map((menu) =>
        client.request(UPDATE_MENU_MUTATION, {
          id: menu.id,
          data: { priority: menu.priority - 1 },
        })
      )
    );

    // 5. بروزرسانی لوکال state
    const updatedMenus = menus
      .filter((m) => m.id !== deleteId)
      .map((m) => {
        if (
          (m.parent?.id || null) === parentId &&
          m.priority > deletedPriority
        ) {
          return { ...m, priority: m.priority - 1 };
        }
        return m;
      });

    setMenus(updatedMenus.sort((a, b) => a.priority - b.priority));
    setStatus("✅ منو با موفقیت حذف و اولویت‌ها بروزرسانی شد.");
  } catch (error: any) {
    console.error("Delete menu error:", error);
    setStatus(`❌ خطا در حذف منو: ${error.message}`);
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
  setEditParentId(menu.parent ? menu.parent.id : null);
  setEditPriority(menu.priority);
};


const handleSaveEdit = async () => {
  if (!editMenu) return;

  if (editPriority < 1) {
    setStatus("اولویت باید عددی بزرگتر یا مساوی یک باشد.");
    return;
  }

  setSaving(true);
  setStatus("");

  try {
    const oldPriority = editMenu.priority;
    const newPriority = editPriority;
    const parentId = editParentId;

    if (oldPriority === newPriority && parentId === (editMenu.parent?.id || null)) {
      // فقط آپدیت ساده چون اولویت و والد تغییر نکرده
      await client.request(UPDATE_MENU_MUTATION, {
        id: editMenu.id,
        data: {
          title: editTitle.trim(),
          link: editLink.trim(),
          priority: newPriority,
          parent: parentId ? { connect: { id: parentId } } : { disconnect: true },
        },
      });
    } else {


      const oldParentId = editMenu.parent?.id || null;

      const oldParentMenus = menus.filter(
        (m) => (m.parent?.id || null) === oldParentId && m.id !== editMenu.id
      );

      const newParentMenus = menus.filter(
        (m) => (m.parent?.id || null) === parentId && m.id !== editMenu.id
      );

      const toDecrease = oldParentMenus.filter((m) => m.priority > oldPriority);

      const toIncrease = newParentMenus.filter((m) => m.priority >= newPriority);

      // اعمال تغییرات در سرور
      await Promise.all([
        ...toDecrease.map((menu) =>
          client.request(UPDATE_MENU_MUTATION, {
            id: menu.id,
            data: { priority: menu.priority - 1 },
          })
        ),
        ...toIncrease.map((menu) =>
          client.request(UPDATE_MENU_MUTATION, {
            id: menu.id,
            data: { priority: menu.priority + 1 },
          })
        ),
      ]);

      // آپدیت منوی ویرایش شده
      await client.request(UPDATE_MENU_MUTATION, {
        id: editMenu.id,
        data: {
          title: editTitle.trim(),
          link: editLink.trim(),
          priority: newPriority,
          parent: parentId ? { connect: { id: parentId } } : { disconnect: true },
        },
      });
    }

    // به‌روزرسانی لوکال state

    // حذف منوی ویرایش شده از آرایه برای تغییر اولویت
    let tempMenus = menus.filter((m) => m.id !== editMenu.id);

    // کاهش اولویت منوهای oldParent
    tempMenus = tempMenus.map((m) => {
      if ((m.parent?.id || null) === (editMenu.parent?.id || null) && m.priority > editMenu.priority) {
        return { ...m, priority: m.priority - 1 };
      }
      return m;
    });

    // افزایش اولویت منوهای newParent
    tempMenus = tempMenus.map((m) => {
      if ((m.parent?.id || null) === (editParentId || null) && m.priority >= newPriority) {
        return { ...m, priority: m.priority + 1 };
      }
      return m;
    });

    // اضافه کردن منوی ویرایش شده با اولویت و والد جدید
    const updatedMenu: MenuItem = {
      ...editMenu,
      title: editTitle.trim(),
      link: editLink.trim(),
      priority: newPriority,
      parent: parentId ? { id: parentId, title: "" } : null,
    };

    tempMenus.push(updatedMenu);

    setMenus(tempMenus.sort((a, b) => a.priority - b.priority));
    setEditMenu(null);
    setStatus("✅ ویرایش منو با موفقیت انجام شد.");
  } catch (error: any) {
    console.error("Update menu error:", error);
    setStatus(`❌ خطا در ویرایش منو: ${error.message}`);
  } finally {
    setSaving(false);
  }
};

const handleDragEnd = async (result: DropResult) => {
  if (!result.destination) return;

  const mainMenus = menus.filter((menu) => !menu.parent);
  const otherMenus = menus.filter((menu) => menu.parent); // زیرمنوها

  const reordered = Array.from(mainMenus);
  const [moved] = reordered.splice(result.source.index, 1);
  reordered.splice(result.destination.index, 0, moved);

  // اختصاص اولویت جدید
  const updatedMainMenus = reordered.map((menu, index) => ({
    ...menu,
    priority: index + 1,
  }));

  // 👈 این خط باعث میشه UI بلافاصله آپدیت بشه
  setMenus([...updatedMainMenus, ...otherMenus]);

  try {
    await Promise.all(
      updatedMainMenus.map((menu) =>
        client.request(UPDATE_MENU_MUTATION, {
          id: menu.id,
          data: { priority: menu.priority },
        })
      )
    );
    setStatus("✅ ترتیب منو ها با موفقیت به‌ روز رسانی شد.");
    fetchMenus(); // اختیاریه، چون قبلاً setMenus زدی
  } catch (error: any) {
    console.error("Reorder error:", error);
    setStatus(`❌ خطا در تغییر ترتیب: ${error.message}`);
  }
};

  const mainMenus = menus.filter((menu) => !menu.parent);
  const subMenus = (parentId: string) =>
    menus.filter((menu) => menu.parent?.id === parentId);

  return (
    <AdminLayout>
      <div className="p-8 flex flex-col md:flex-row gap-8 max-w-7xl mx-auto">
        {/* فرم افزودن منو */}
        <div className="md:w-1/2">
          <ComponentCard title="افزودن منو" className="font-shabnam text-xl">
            <div className="space-y-6">
              <div>
                <Label className="font-shabnam text-xl">عنوان منو</Label>
                <Input
                  name="title"
                  type="text"
                  placeholder="عنوان منو را وارد کنید"
                  onChange={(e) => setNewTitle(e.target.value)}
                  disabled={saving}
                  className="font-shabnam"
                />
              </div>
              <div>
                <Label className="font-shabnam text-xl">لینک</Label>
                <Input
                  name="link"
                  type="text"
                  placeholder="https://example.com"
                  onChange={(e) => setNewLink(e.target.value)}
                  disabled={saving}
                />
              </div>
              <div>
                <Label className="font-shabnam text-xl">اولویت</Label>
                <Input
                  name="priority"
                  type="number"
                  placeholder="1"
                  onChange={(e) =>
                    setNewPriority(parseInt(e.target.value) || 1)
                  }
                  disabled={saving}
                />
              </div>
              <div>
                <Label className="font-shabnam text-xl text-black">
                  انتخاب فهرست
                </Label>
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
          <ComponentCard title="لیست منو ها">
            <DragDropContext onDragEnd={handleDragEnd}>
              <Droppable droppableId="menu-list">
                {(provided) => (
                  <ul
                    className="space-y-2"
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                  >
                    {mainMenus.map((menu, index) => (
                      <Draggable
                        key={menu.id}
                        draggableId={menu.id}
                        index={index}
                      >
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
                                <button
                                  onClick={() => handleEditClick(menu)}
                                  className="text-blue-600 hover:text-blue-800 text-sm"
                                >
                                  ویرایش
                                </button>
                                <button
                                  onClick={() => handleDeleteClick(menu.id)}
                                  className="text-red-600 hover:text-red-800 text-sm"
                                >
                                  حذف
                                </button>
                              </div>
                            </div>

                            {/* زیرمنوها */}
                            {subMenus(menu.id).length > 0 && (
                              <ul className="ml-6 mt-2 space-y-1 border-l-2 border-gray-300 pl-3">
                                {subMenus(menu.id).map((sub) => (
                                  <li
                                    key={sub.id}
                                    className="flex justify-between items-center text-sm bg-gray-100 p-1 rounded"
                                  >
                                    <div>
                                      <strong>{sub.title}</strong>
                                      <span className="ml-2 px-1 py-0.5 text-xs rounded bg-gray-200 text-gray-700">
                                        اولویت: {sub.priority}
                                      </span>
                                    </div>
                                    <div className="flex gap-2">
                                      <button
                                        onClick={() => handleEditClick(sub)}
                                        className="text-blue-600 hover:text-blue-800 text-xs"
                                      >
                                        ویرایش
                                      </button>
                                      <button
                                        onClick={() => handleDeleteClick(sub.id)}
                                        className="text-red-600 hover:text-red-800 text-xs"
                                      >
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
            <div
              className="bg-white rounded-lg shadow-lg max-w-md w-full p-6 relative"
              onClick={(e) => e.stopPropagation()}
            >
              {/* دکمه بستن */}
              <button
                onClick={() => setEditMenu(null)}
                className="absolute top-2 left-2 text-gray-600 hover:text-red-600 text-xl"
              >
                ×
              </button>

              <h3 className="text-lg font-bold mb-4">
                ویرایش منو: {editMenu.title}
              </h3>

              <div className="space-y-4">
                {/* عنوان */}
                <div>
                  <Label className="font-shabnam">عنوان منو</Label>
                  <Input
                    name="editTitle"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    disabled={saving}
                    placeholder="عنوان را وارد کنید"
                  />
                </div>

                {/* لینک */}
                <div>
                  <Label className="font-shabnam">لینک</Label>
                  <Input
                    name="editLink"
                    value={editLink}
                    onChange={(e) => setEditLink(e.target.value)}
                    disabled={saving}
                    placeholder="https://example.com"
                  />
                </div>

                {/* والد */}
                <div>
                  <Label className="font-shabnam">والد</Label>
                  <select
                    className="w-full border rounded px-3 py-2"
                    value={editParentId || ""}
                    onChange={(e) => setEditParentId(e.target.value || null)}
                    disabled={saving}
                  >
                    <option value="">منوی اصلی</option>
                    {mainMenus
                      .filter((menu) => menu.id !== editMenu.id)
                      .map((menu) => (
                        <option key={menu.id} value={menu.id}>
                          {menu.title}
                        </option>
                      ))}
                  </select>
                </div>

                {/* اولویت */}
                <div>
                  <Label className="font-shabnam">اولویت</Label>
                  <Input
                    type="number"
                    name="editPriority"
                    value={editPriority}
                    onChange={(e) =>
                      setEditPriority(parseInt(e.target.value) || 1)
                    }
                    disabled={saving}
                    placeholder="1"
                  />
                </div>

                {/* دکمه‌ها */}
                <div className="flex justify-between mt-4">
                  <button
                    onClick={handleSaveEdit}
                    className="bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700"
                    disabled={saving}
                  >
                    ذخیره تغییرات
                  </button>
                  <button
                    onClick={() => setEditMenu(null)}
                    className="bg-gray-500 text-white py-2 px-4 rounded hover:bg-red-600"
                    disabled={saving}
                  >
                    انصراف
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}


      {/* ✅ Confirm Modal */}
      <ConfirmModal
        isOpen={isModalOpen}
        message="آیا مطمئن هستید که می‌خواهید این منو را حذف کنید؟"
        onConfirm={deleteMenu}
        onCancel={() => {
          setIsModalOpen(false);
          setDeleteId(null);
        }}
      />
    </AdminLayout>
  );
}


