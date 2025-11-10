"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminLayout from "@/layout/AdminLayout";
import Image from "next/image";
import ImageSelector from "@/components/uppy/imageselector";
import { 
  FaSave, 
  FaTimes, 
  FaImage, 
  FaUserShield, 
  FaBell, 
  FaChevronDown, 
  FaChevronUp,
  FaCheck,
  FaPlus
} from "react-icons/fa";

interface Permission {
  id: string;
  name: string;
}

type SelectedMedia = {
  id: string;
  url: string;
  type: "image" | "video";
};

export default function AddRolePage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [openSubjects, setOpenSubjects] = useState<Record<string, boolean>>({});
  const [loadingPermissions, setLoadingPermissions] = useState(true);
  const [allSmsEvents, setAllSmsEvents] = useState<
    { id: string; label: string; value: string }[]
  >([]);
  const [selectedSmsEventIds, setSelectedSmsEventIds] = useState<string[]>([]);
  
  // Image selection state
  const [imageUrl, setImageUrl] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState("");
  const [selectedImages, setSelectedImages] = useState<SelectedMedia[]>([]);

  // Permission translation
  const translatePermission = (key: string): string => {
    const actions: Record<string, string> = {
      create: "ایجاد",
      read: "مشاهده",
      update: "ویرایش",
      delete: "حذف",
    };

    const subjects: Record<string, string> = {
      user: "کاربر",
      role: "نقش",
      permission: "سطح دسترسی",
      post: "پست",
      tag: "برچسب",
      category: "دسته‌بندی",
      slider: "اسلایدر",
      folder: "فولدر",
      image: "تصویر",
      menu: "منو",
      productcategory: "دسته‌بندی محصول",
      product: "محصول",
      variant: "متغیر محصول",
      price: "قیمت",
      attribute: "ویژگی",
      attributevalue: "مقدار ویژگی",
      stocktransaction: "تراکنش انبار",
      pageview: "بازدید صفحه",
      order: "سفارش",
      orderitem: "آیتم سفارش",
      comment: "دیدگاه",
      siteseo: "سئو صفحه",
      organizational: "سازمانی",
      personalprofile: "شخصی",
      sociallink: "شبکه‌اجتماعی",
      chatroom: "چت‌روم",
      message: "پیام",
      coupon: "کوپن",
      rating: "امتیاز",
      discount: "تخفیف",
    };

    const [action, subject] = key.split(":");
    return `${actions[action] || action} ${subjects[subject] || subject}`;
  };

  const groupPermissionsBySubject = (permissions: Permission[]) => {
    const grouped: Record<string, Permission[]> = {};
    permissions.forEach((p) => {
      const [, subject] = p.name.split(":");
      if (!grouped[subject]) grouped[subject] = [];
      grouped[subject].push(p);
    });
    return grouped;
  };

  // Load permissions and folders
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const res = await fetch("/api/permissions/fetch");
        const perms = await res.json();
        setAllPermissions(perms);
      } catch (err) {
        console.error("❌ Error loading permissions:", err);
      } finally {
        setLoadingPermissions(false);
      }
    };

    const loadFolders = async () => {
      try {
        const res = await fetch("/api/folders");
        const data = await res.json();
        if (data.folders?.length) {
          setFolders(data.folders);
          setSelectedFolder(data.folders[0]);
        }
      } catch (err) {
        console.error("❌ Error loading folders:", err);
      }
    };

    const loadSmsEvents = async () => {
      try {
        const res = await fetch("/api/sms/getsms");
        const data = await res.json();
        setAllSmsEvents(data || []);
      } catch (err) {
        console.error("❌ Error loading SMS events:", err);
      }
    };

    loadPermissions();
    loadFolders();
    loadSmsEvents();
  }, []);

  // Handle permission selection
  const handleSelect = (permId: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? [...prev, permId] : prev.filter((id) => id !== permId)
    );
  };

  const handleSelectAllInSubject = (subject: string, checked: boolean) => {
    const permsInSubject = groupedPermissions[subject].map((p) => p.id);
    setSelectedIds((prev) => {
      if (checked) {
        return Array.from(new Set([...prev, ...permsInSubject]));
      } else {
        return prev.filter((id) => !permsInSubject.includes(id));
      }
    });
  };

  const toggleSubject = (subject: string) => {
    setOpenSubjects((prev) => ({
      ...prev,
      [subject]: !prev[subject],
    }));
  };

  const handleSmsEventSelect = (eventId: string, checked: boolean) => {
    setSelectedSmsEventIds((prev) =>
      checked ? [...prev, eventId] : prev.filter((id) => id !== eventId)
    );
  };

  // Form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      alert("نام نقش را وارد کنید");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/roles/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          permissionIds: selectedIds,
          imageUrl: imageUrl || "",
          smsEventIds: selectedSmsEventIds,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "خطا در ذخیره نقش");
      }

      alert("✅ نقش با موفقیت ایجاد شد");
      router.push("/roles");
    } catch (err) {
      console.error(err);
      alert("❌ ایجاد نقش با مشکل مواجه شد");
    } finally {
      setLoading(false);
    }
  };

  // Group permissions
  const groupedPermissions = groupPermissionsBySubject(allPermissions);

  if (loadingPermissions) {
    return (
      <AdminLayout>
        <div className="min-h-screen bg-gray-50/30 flex items-center justify-center">
          <div className="flex flex-col items-center justify-center gap-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <span className="text-gray-600">در حال بارگذاری دسترسی‌ها...</span>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-50/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">ایجاد نقش جدید</h1>
                <p className="mt-2 text-sm text-gray-600">
                  تعریف نقش جدید و تنظیم دسترسی‌های مربوطه
                </p>
              </div>
              
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-gray-700 bg-white px-3 py-2 rounded-xl border border-gray-200">
                  {selectedIds.length} دسترسی انتخاب شده
                </span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col lg:flex-row gap-6">
            {/* Left Sidebar - Basic Info */}
            <div className="lg:w-1/3 space-y-6">
              {/* Role Info Card */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <FaUserShield className="text-blue-600" />
                  اطلاعات نقش
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                      نام نقش 
                    </label>
                    <input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50/50"
                      placeholder="مثال: مدیر سیستم"
                      required
                    />
                  </div>

                  {/* Image Selection */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FaImage className="inline ml-1 text-gray-400" />
                      تصویر شاخص
                    </label>
                    
                    {imageUrl ? (
                      <div className="relative group">
                        <Image
                          src={imageUrl}
                          width={320}
                          height={180}
                          className="rounded-xl w-full h-48 object-cover border-2 border-white shadow-sm"
                          alt="تصویر شاخص"
                        />
                        <button
                          type="button"
                          onClick={() => setImageUrl("")}
                          className="absolute top-3 right-3 bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center hover:bg-red-600 shadow-lg transition-all duration-200"
                        >
                          <FaTimes className="text-sm" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsModalOpen(true)}
                        className="w-full py-4 px-4 border-2 border-dashed border-gray-300 rounded-xl hover:border-blue-400 hover:bg-blue-50/50 transition-all duration-200 flex flex-col items-center justify-center gap-2 text-gray-500"
                      >
                        <FaImage className="text-2xl" />
                        <span>انتخاب یا آپلود تصویر</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => router.back()}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 transition-all duration-200 font-medium"
                  >
                    <FaTimes />
                    انصراف
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? "در حال ذخیره..." : "ذخیره نقش"}
                  </button>
                </div>
              </div>
            </div>

            {/* Right Content - Permissions */}
            <div className="lg:w-2/3 space-y-6">
              {/* Permissions Card */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <FaUserShield className="text-green-600" />
                    دسترسی‌های سیستم
                  </h3>
                </div>
                
                <div className="p-6 space-y-4 max-h-[600px] overflow-y-auto">
                  {Object.entries(groupedPermissions).map(([subject, perms]) => {
                    const permsByAction: Record<string, Permission> = {};
                    perms.forEach((p) => {
                      const [action] = p.name.split(":");
                      permsByAction[action] = p;
                    });

                    const actions = ["create", "read", "update", "delete"];
                    const allPermsInSubject = perms.map((p) => p.id);
                    const allSelected = allPermsInSubject.every((id) =>
                      selectedIds.includes(id)
                    );
                    const someSelected = allPermsInSubject.some((id) =>
                      selectedIds.includes(id)
                    );

                    return (
                      <div
                        key={subject}
                        className="border border-gray-200 rounded-xl bg-white overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleSubject(subject)}
                          className="w-full flex items-center justify-between px-5 py-4 font-semibold text-gray-800 bg-white hover:bg-gray-50 transition-all duration-200"
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-3 h-3 rounded-full ${
                              allSelected ? 'bg-green-500' : someSelected ? 'bg-yellow-500' : 'bg-gray-300'
                            }`} />
                            <span className="text-base">
                              {translatePermission(`read:${subject}`).split(" ")[1]}
                            </span>
                            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                              {perms.length} دسترسی
                            </span>
                          </div>
                          {openSubjects[subject] ? <FaChevronUp /> : <FaChevronDown />}
                        </button>

                        {openSubjects[subject] && (
                          <div className="px-5 py-4 border-t border-gray-100 space-y-4 bg-gray-50/30">
                            <div className="flex items-center justify-between">
                              <button
                                type="button"
                                onClick={() =>
                                  handleSelectAllInSubject(subject, !allSelected)
                                }
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all duration-200 font-medium text-sm
                                  ${
                                    allSelected
                                      ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                                      : "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                                  }
                                `}
                              >
                                {allSelected ? <FaTimes /> : <FaCheck />}
                                {allSelected ? "لغو انتخاب همه" : "انتخاب همه"}
                              </button>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                              {actions.map((action) => {
                                const perm = permsByAction[action];
                                if (!perm) return null;
                                const isSelected = selectedIds.includes(perm.id);

                                return (
                                  <button
                                    key={perm.id}
                                    type="button"
                                    onClick={() => handleSelect(perm.id, !isSelected)}
                                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border transition-all duration-200 font-medium text-sm
                                      ${
                                        isSelected
                                          ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100 shadow-sm"
                                          : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                                      }
                                    `}
                                  >
                                    {isSelected && <FaCheck className="text-xs" />}
                                    {translatePermission(perm.name).split(" ")[0]}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SMS Events Card */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <FaBell className="text-blue-800" />
                    اعلان‌های پیامکی
                  </h3>
                </div>
                
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {allSmsEvents.map((event) => {
                      const isSelected = selectedSmsEventIds.includes(event.id);
                      return (
                        <button
                          key={event.id}
                          type="button"
                          onClick={() => handleSmsEventSelect(event.id, !isSelected)}
                          className={`flex items-center gap-3 p-4 rounded-xl border transition-all duration-200 text-right
                            ${
                              isSelected
                                ? "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100 shadow-sm"
                                : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                            }
                          `}
                        >
                          <div className={`w-3 h-3 rounded-full ${isSelected ? 'bg-purple-500' : 'bg-gray-300'}`} />
                          <span className="flex-1 text-sm font-medium">{event.label}</span>
                          {isSelected && <FaCheck className="text-purple-500 text-xs" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Image Selection Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl h-[80vh] overflow-hidden flex flex-col">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">انتخاب تصویر</h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors duration-200"
                >
                  <FaTimes className="text-xl" />
                </button>
              </div>
              
              <div className="flex-1 overflow-hidden">
                <ImageSelector
                  folders={folders}
                  selectedFolder={selectedFolder}
                  setSelectedFolder={setSelectedFolder}
                  selectedImages={selectedImages}
                  setSelectedImages={setSelectedImages}
                  setIsModalOpen={setIsModalOpen}
                  multiple={false}
                  onConfirm={(selected: { id: string; url: string }[]) => {
                    if (selected.length > 0) setImageUrl(selected[0].url);
                    setIsModalOpen(false);
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}