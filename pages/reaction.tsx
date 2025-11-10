"use client";

import { useEffect, useState } from "react";
import AdminLayout from "@/layout/AdminLayout";

interface ReactionType {
  id: string;
  name: string;
  type: "button" | "emoji" | "star";
  svg?: string;
  maxStars?: number;
}

interface ReactionSetting {
  id: string;
  module: "post" | "product";
  reactionTypes: ReactionType[];
}

interface ModuleSettingProps {
  module: "post" | "product";
  setting?: ReactionSetting;
  reactionTypes: ReactionType[];
  onChangeSetting: (module: "post" | "product", selectedIds: string[]) => Promise<void>;
  onDeleteSetting: (id: string) => void;
}

// Extract module setting component to fix hooks issue
const ModuleSetting: React.FC<ModuleSettingProps> = ({
  module,
  setting,
  reactionTypes,
  onChangeSetting,
  onDeleteSetting,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    setting?.reactionTypes.map((r) => r.id) || []
  );
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    // Update when fetched data changes
    setSelectedIds(setting?.reactionTypes.map((r) => r.id) || []);
  }, [setting]);

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const ids = Array.from(e.target.selectedOptions).map((o) => o.value);
    if (ids.length > 2) {
      alert("فقط می‌توانید حداکثر ۲ واکنش انتخاب کنید");
      return;
    }
    setSelectedIds(ids);
  };

  const handleSaveSetting = async () => {
    setIsSaving(true);
    try {
      await onChangeSetting(module, selectedIds);
      alert("تنظیمات با موفقیت ذخیره شد ✅");
    } catch (err) {
      console.error("Error saving settings:", err);
      alert("خطا در ذخیره تنظیمات");
    } finally {
      setIsSaving(false);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "button":
        return "🔘";
      case "emoji":
        return "😊";
      case "star":
        return "⭐";
      default:
        return "❓";
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "button":
        return "bg-blue-100 text-blue-800";
      case "emoji":
        return "bg-green-100 text-green-800";
      case "star":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const moduleInfo = {
    post: { name: "مقالات", color: "text-blue-700" },
    product: { name: "محصولات", color: "text-green-700" },
  }[module];

  return (
    <div className="border border-gray-200 rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className={`${
              moduleInfo?.color || "bg-gray-50 text-gray-700"
            } px-2 py-1 rounded-md flex items-center gap-2`}
          >
            <span className="font-semibold">
              {moduleInfo?.name || "نامعلوم"}
            </span>
          </div>
        </div>
        {setting && (
          <button
            onClick={() => onDeleteSetting(setting.id)}
            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
            title="حذف تنظیمات"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        )}
      </div>

      <select
        multiple
        value={selectedIds}
        onChange={handleSelectChange}
        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
      >
        {reactionTypes.map((rt) => (
          <option key={rt.id} value={rt.id}>
            {rt.name} ({rt.type})
          </option>
        ))}
      </select>

      <div className="mt-4 flex justify-end">
        <button
          onClick={handleSaveSetting}
          disabled={isSaving}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
        >
          {isSaving ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              در حال ذخیره...
            </>
          ) : (
            <>
              💾 ذخیره تنظیمات
            </>
          )}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        {setting?.reactionTypes.map((rt) => (
          <div
            key={rt.id}
            className="p-2 bg-gray-50 border border-gray-200 rounded-lg flex items-center gap-2"
          >
            {rt.svg ? (
              <div
                className="w-6 h-6 flex items-center justify-center"
                dangerouslySetInnerHTML={{ __html: rt.svg }}
              />
            ) : (
              <span>{getTypeIcon(rt.type)}</span>
            )}
            <span className="font-medium">{rt.name}</span>
            <span
              className={`px-2 py-1 rounded-full text-xs ${getTypeColor(
                rt.type
              )}`}
            >
              {rt.type}
            </span>
            {rt.type === "star" && (
              <span className="text-yellow-500 text-sm">
                ⭐ {rt.maxStars}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default function ReactionsAdminPage() {
  const [reactionTypes, setReactionTypes] = useState<ReactionType[]>([]);
  const [reactionSettings, setReactionSettings] = useState<ReactionSetting[]>(
    []
  );
  const [newReaction, setNewReaction] = useState({
    name: "",
    type: "button" as "button" | "emoji" | "star",
    svg: "",
    maxStars: 5,
  });
  const [editingReaction, setEditingReaction] = useState<ReactionType | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"types" | "settings">("types");
  const [isAdding, setIsAdding] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Data fetching
  const fetchData = async () => {
    try {
      const [typesRes, settingsRes] = await Promise.all([
        fetch("/api/reactions/types"),
        fetch("/api/reactions/settings"),
      ]);
      
      if (!typesRes.ok) throw new Error("Failed to fetch reaction types");
      if (!settingsRes.ok) throw new Error("Failed to fetch reaction settings");
      
      const typesData = await typesRes.json();
      const settingsData = await settingsRes.json();
      
      setReactionTypes(typesData);
      setReactionSettings(settingsData);
    } catch (err) {
      console.error("Fetch error:", err);
      alert("خطا در بارگذاری داده‌ها");
    } finally {
      setLoading(false);
    }
  };

  // Reaction Type CRUD operations
  const handleAddReactionType = async () => {
    if (!newReaction.name.trim()) return;

    setIsAdding(true);
    try {
      const res = await fetch("/api/reactions/types", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newReaction),
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to add reaction type");
      }
      
      const saved = await res.json();
      setReactionTypes([...reactionTypes, saved]);
      setNewReaction({ name: "", type: "button", svg: "", maxStars: 5 });
      alert("واکنش با موفقیت اضافه شد ✅");
    } catch (err: any) {
      console.error(err);
      alert(err.message || "خطا در افزودن واکنش");
    } finally {
      setIsAdding(false);
    }
  };

  const handleEditReactionType = async () => {
    if (!editingReaction || !editingReaction.name.trim()) return;

    setIsEditing(true);
    try {
      const res = await fetch(`/api/reactions/types/${editingReaction.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingReaction),
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update reaction type");
      }
      
      const updated = await res.json();
      setReactionTypes((prev) =>
        prev.map((rt) => (rt.id === updated.id ? updated : rt))
      );
      setEditingReaction(null);
      alert("واکنش با موفقیت ویرایش شد ✅");
    } catch (err: any) {
      console.error(err);
      alert(err.message || "خطا در ویرایش واکنش");
    } finally {
      setIsEditing(false);
    }
  };

  const handleDeleteReactionType = async (id: string) => {
    if (!confirm("آیا از حذف این واکنش مطمئن هستید؟")) return;

    try {
      const res = await fetch(`/api/reactions/types/${id}`, {
        method: "DELETE",
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to delete reaction type");
      }

      const result = await res.json();
      if (result.success) {
        setReactionTypes((prev) => prev.filter((r) => r.id !== id));
        alert("واکنش با موفقیت حذف شد ✅");
      } else {
        throw new Error("Failed to delete reaction type");
      }
    } catch (err: any) {
      console.error("Delete error:", err);
      alert(err.message || "خطا در حذف واکنش");
    }
  };

  // Module Settings operations - FIXED
  const handleChangeSetting = async (module: "post" | "product", selectedIds: string[]) => {
    try {
      // Find existing setting for this module
      const existingSetting = reactionSettings.find(s => s.module === module);
      
      let res: Response;
      
      if (existingSetting) {
        // UPDATE existing setting
        res = await fetch(`/api/reactions/settings/${existingSetting.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reactionTypeIds: selectedIds }),
        });
      } else {
        // CREATE new setting
        res = await fetch("/api/reactions/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ module, reactionTypeIds: selectedIds }),
        });
      }

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to save settings");
      }

      const updatedSetting = await res.json();
      
      // Update state
      setReactionSettings(prev => {
        const filtered = prev.filter(s => s.module !== module);
        return [...filtered, updatedSetting];
      });
      
    } catch (err: any) {
      console.error("Error saving settings:", err);
      throw err; // Re-throw to handle in component
    }
  };

  const handleDeleteSetting = async (id: string) => {
    if (!confirm("آیا از حذف این تنظیمات اطمینان دارید؟")) return;

    try {
      const res = await fetch(`/api/reactions/settings/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to delete setting");
      }

      const result = await res.json();
      if (result.success) {
        setReactionSettings((prev) => prev.filter((setting) => setting.id !== id));
        alert("تنظیمات با موفقیت حذف شد ✅");
      } else {
        throw new Error("Failed to delete setting");
      }
    } catch (err: any) {
      console.error("Delete setting error:", err);
      alert(err.message || "خطا در حذف تنظیمات");
    }
  };

  // UI helper functions
  const getTypeIcon = (type: string) => {
    switch (type) {
      case "button":
        return "🔘";
      case "emoji":
        return "😊";
      case "star":
        return "⭐";
      default:
        return "❓";
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "button":
        return "bg-blue-100 text-blue-800";
      case "emoji":
        return "bg-green-100 text-green-800";
      case "star":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const startEditing = (reaction: ReactionType) => {
    setEditingReaction({ ...reaction });
  };

  const cancelEditing = () => {
    setEditingReaction(null);
  };

  // Effects
  useEffect(() => {
    fetchData();
  }, []);

  // Loading state
  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </AdminLayout>
    );
  }

  // Render functions (keep the same as before)
  const renderReactionForm = () => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        {editingReaction ? "ویرایش واکنش" : "واکنش جدید"}
      </h3>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            نام واکنش
          </label>
          <input
            type="text"
            placeholder="مثلاً: لایک، امتیاز‌دهی و..."
            value={editingReaction ? editingReaction.name : newReaction.name}
            onChange={(e) =>
              editingReaction
                ? setEditingReaction({
                    ...editingReaction,
                    name: e.target.value,
                  })
                : setNewReaction({ ...newReaction, name: e.target.value })
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            نوع واکنش
          </label>
          <select
            value={editingReaction ? editingReaction.type : newReaction.type}
            onChange={(e) => {
              const value = e.target.value as "button" | "emoji" | "star";
              editingReaction
                ? setEditingReaction({ ...editingReaction, type: value })
                : setNewReaction({ ...newReaction, type: value });
            }}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
          >
            <option value="button">دکمه (Button)</option>
            <option value="emoji">ایموجی (Emoji)</option>
            <option value="star">ستاره (Star)</option>
          </select>
        </div>

        {((editingReaction ? editingReaction.type : newReaction.type) ===
          "button" ||
          (editingReaction ? editingReaction.type : newReaction.type) ===
            "emoji") && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              آیکون SVG (اختیاری)
            </label>
            <textarea
              placeholder="کد SVG را اینجا وارد کنید..."
              value={
                editingReaction ? editingReaction.svg || "" : newReaction.svg
              }
              onChange={(e) =>
                editingReaction
                  ? setEditingReaction({
                      ...editingReaction,
                      svg: e.target.value,
                    })
                  : setNewReaction({ ...newReaction, svg: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors h-24 font-mono text-sm"
            />
          </div>
        )}

        {(editingReaction ? editingReaction.type : newReaction.type) ===
          "star" && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              حداکثر تعداد ستاره
            </label>
            <input
              type="number"
              min="1"
              max="10"
              value={
                editingReaction
                  ? editingReaction.maxStars || 5
                  : newReaction.maxStars
              }
              onChange={(e) =>
                editingReaction
                  ? setEditingReaction({
                      ...editingReaction,
                      maxStars: Number(e.target.value),
                    })
                  : setNewReaction({
                      ...newReaction,
                      maxStars: Number(e.target.value),
                    })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            />
          </div>
        )}

        <div className="flex gap-3">
          {editingReaction ? (
            <>
              <button
                onClick={handleEditReactionType}
                disabled={!editingReaction.name.trim() || isEditing}
                className="flex-1 bg-green-600 text-white py-2.5 px-4 rounded-lg font-medium hover:bg-green-700 focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                {isEditing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    در حال ویرایش...
                  </>
                ) : (
                  <>
                    <span>💾</span>
                    ذخیره تغییرات
                  </>
                )}
              </button>
              <button
                onClick={cancelEditing}
                className="px-6 bg-gray-500 text-white py-2.5 rounded-lg font-medium hover:bg-gray-600 transition-colors"
              >
                لغو
              </button>
            </>
          ) : (
            <button
              onClick={handleAddReactionType}
              disabled={!newReaction.name.trim() || isAdding}
              className="w-full bg-blue-600 text-white py-2.5 px-4 rounded-lg font-medium hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {isAdding ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  در حال افزودن...
                </>
              ) : (
                <>
                  <span>➕</span>
                  افزودن واکنش
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );

  const renderReactionTypesList = () => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      <div className="p-6 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">لیست واکنش‌ها</h3>
        <p className="text-gray-600 text-sm mt-1">
          {reactionTypes.length} واکنش تعریف شده
        </p>
      </div>

      <div className="p-6">
        {reactionTypes.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-gray-400 text-4xl mb-3">😴</div>
            <p className="text-gray-500">هنوز هیچ واکنشی تعریف نشده است.</p>
          </div>
        ) : (
          <div className="grid gap-3">
            {reactionTypes.map((reaction) => (
              <div
                key={reaction.id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors group"
              >
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-3">
                    {reaction.svg ? (
                      <div
                        className="w-8 h-8 flex items-center justify-center"
                        dangerouslySetInnerHTML={{ __html: reaction.svg }}
                      />
                    ) : (
                      <span className="text-xl">
                        {getTypeIcon(reaction.type)}
                      </span>
                    )}

                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-gray-900">
                          {reaction.name}
                        </p>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(
                            reaction.type
                          )}`}
                        >
                          {reaction.type}
                        </span>
                      </div>
                      {reaction.type === "star" && (
                        <p className="text-sm text-gray-600 mt-1">
                          {reaction.maxStars} ستاره
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                  <button
                    onClick={() => startEditing(reaction)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                    title="ویرایش واکنش"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                      />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDeleteReactionType(reaction.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    title="حذف واکنش"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderModuleSettings = () => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      <div className="p-6 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">
          تنظیمات ماژول‌ها
        </h3>
        <p className="text-gray-600 text-sm mt-1">
          انتخاب حداکثر دو واکنش پیش‌فرض برای هر ماژول
        </p>
      </div>

      <div className="p-6">
        <div className="grid gap-6">
          {["post", "product"].map((module) => {
            const setting = reactionSettings.find((s) => s.module === module);
            
            return (
              <ModuleSetting
                key={module}
                module={module as "post" | "product"}
                setting={setting}
                reactionTypes={reactionTypes}
                onChangeSetting={handleChangeSetting}
                onDeleteSetting={handleDeleteSetting}
              />
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <AdminLayout>
      <div className="">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              مدیریت واکنش‌ها
            </h1>
            <p className="text-gray-600 mt-1">
              مدیریت انواع واکنش‌ها و تنظیمات ماژول‌ها
            </p>
          </div>

          {/* Tab Navigation */}
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setActiveTab("types")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                activeTab === "types"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              انواع واکنش‌ها
            </button>
            <button
              onClick={() => setActiveTab("settings")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                activeTab === "settings"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              تنظیمات ماژول‌ها
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Side - Form */}
          <div className="lg:col-span-1">{renderReactionForm()}</div>

          {/* Right Side Content */}
          <div className="lg:col-span-2 space-y-6">
            {activeTab === "types" && renderReactionTypesList()}
            {activeTab === "settings" && renderModuleSettings()}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}