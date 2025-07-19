'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '@/layout/AdminLayout';
import { fetchPermissions } from '../api/permissions/fetch';
import ImageSelector from '@/components/uppy/imageselector'; // حتما مسیر درست باشد

interface Permission {
  id: string;
  name: string;
}

export default function AddRolePage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [openSubjects, setOpenSubjects] = useState<Record<string, boolean>>({});
  const [loadingPermissions, setLoadingPermissions] = useState(true);

  // عکس و مودال انتخاب عکس
  const [imageUrl, setImageUrl] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState('');
  const [selectedImages, setSelectedImages] = useState<{ id: string; url: string }[]>([]);

  // ترجمه دسترسی‌ها
  const translatePermission = (key: string): string => {
    const actions: Record<string, string> = {
      create: 'ایجاد',
      read: 'مشاهده',
      update: 'ویرایش',
      delete: 'حذف',
    };

    const subjects: Record<string, string> = {
      user: 'کاربر',
      role: 'نقش',
      permission: 'سطح دسترسی',
      post: 'پست',
      tag: 'برچسب',
      category: 'دسته‌ بندی',
      slider: 'اسلایدر',
      folder: 'فولدر',
      image: 'تصویر',
      menu: 'منو',
      productcategory: 'دسته‌ بندی محصول',
      product: 'محصول',
      variant: 'متغیر محصول',
      price: 'قیمت',
      attribute: 'ویژگی',
      attributevalue: 'مقدار ویژگی',
      stocktransaction: 'تراکنش انبار',
      pageview: 'بازدید صفحه',
      order: 'سفارش',
      orderitem: 'آیتم سفارش',
      comment: 'دیدگاه',
    };

    const [action, subject] = key.split(':');
    const actionLabel = actions[action] || action;
    const subjectLabel = subjects[subject] || subject;

    return `${actionLabel} ${subjectLabel}`;
  };

  // گروه‌بندی دسترسی‌ها بر اساس موضوع
  const groupPermissionsBySubject = (permissions: Permission[]) => {
    const grouped: Record<string, Permission[]> = {};
    permissions.forEach(p => {
      const [, subject] = p.name.split(':');
      if (!grouped[subject]) grouped[subject] = [];
      grouped[subject].push(p);
    });
    return grouped;
  };

  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const perms = await fetchPermissions();
        setAllPermissions(perms);
      } catch (err) {
        console.error('❌ Error loading permissions:', err);
      } finally {
        setLoadingPermissions(false);
      }
    };

    // دریافت فولدرهای عکس
    const loadFolders = async () => {
      try {
        const res = await fetch('/api/folders');
        const data = await res.json();
        if (data.folders?.length) {
          setFolders(data.folders);
          setSelectedFolder(data.folders[0]);
        }
      } catch (err) {
        console.error('❌ Error loading folders:', err);
      }
    };

    loadPermissions();
    loadFolders();
  }, []);

  const handleSelect = (permId: string, checked: boolean) => {
    setSelectedIds(prev =>
      checked ? [...prev, permId] : prev.filter(id => id !== permId)
    );
  };

  const handleSelectAllInSubject = (subject: string, checked: boolean) => {
    const permsInSubject = groupedPermissions[subject].map(p => p.id);
    setSelectedIds(prev => {
      if (checked) {
        // اضافه کردن همه دسترسی‌ها در موضوع (بدون تکرار)
        const newSet = new Set([...prev, ...permsInSubject]);
        return Array.from(newSet);
      } else {
        // حذف همه دسترسی‌ها در موضوع
        return prev.filter(id => !permsInSubject.includes(id));
      }
    });
  };

  const toggleSubject = (subject: string) => {
    setOpenSubjects(prev => ({
      ...prev,
      [subject]: !prev[subject],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      alert('نام نقش را وارد کنید');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/roles/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, permissionIds: selectedIds, imageUrl }),
      });

      if (!res.ok) throw new Error('خطا در ذخیره نقش');

      alert('✅✅ نقش با موفقیت ایجاد شد');
      router.push('/roles');
    } catch (err) {
      console.error(err);
      alert('❌ ایجاد نقش با مشکل مواجه شد');
    } finally {
      setLoading(false);
    }
  };

  const groupedPermissions = groupPermissionsBySubject(allPermissions);

  if (loadingPermissions) {
    return <AdminLayout><div className="p-4">در حال بارگذاری دسترسی‌ها...</div></AdminLayout>;
  }

  return (
    <AdminLayout>
      <div className="p-4 max-w-7xl mx-auto">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">افزودن نقش جدید</h2>

        <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-6">
          {/* فرم نام نقش */}
          <div className="md:w-1/3 space-y-6 bg-white p-4 rounded shadow-sm">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                نام نقش
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-gray-300 px-3 py-2 rounded shadow-sm focus:ring focus:ring-blue-500"
                placeholder="مثال: مدیر"
              />
            </div>

            {/* بخش تصویر شاخص */}
            <div>
              <p className="font-semibold text-gray-700 mb-2">تصویر شاخص</p>

              {imageUrl && (
                <div className="relative mt-3">
                  <img src={imageUrl} className="rounded-md w-full" alt="تصویر شاخص" />
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="absolute top-1 right-1 bg-red-600 text-white w-5 h-5 text-sm font-bold flex items-center justify-center hover:bg-red-700 shadow"
                    title="حذف تصویر"
                  >
                    &times;
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="w-full py-2 mt-4 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                انتخاب یا آپلود تصویر
              </button>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                type="button"
                onClick={() => router.back()}
                className="px-4 py-2 rounded border border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                لغو
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700"
              >
                {loading ? 'در حال ذخیره...' : 'ذخیره'}
              </button>
            </div>
          </div>

          {/* لیست دسترسی‌ها */}
          <div className="md:w-2/3 space-y-3">
            {Object.entries(groupedPermissions).map(([subject, perms]) => {
              // وضعیت چک‌کردن کامل Select All برای این موضوع
              const allSelected = perms.every(p => selectedIds.includes(p.id));
              return (
                <div key={subject} className="border rounded shadow-sm bg-white">
                  <button
                    type="button"
                    onClick={() => toggleSubject(subject)}
                    className="w-full text-right px-4 py-3 font-semibold text-gray-700 hover:bg-gray-100 flex justify-between items-center"
                  >
                    <span>{translatePermission(`read:${subject}`).split(' ')[1]}</span>
                    <svg
                      className={`w-5 h-5 transition-transform duration-200 ${openSubjects[subject] ? 'rotate-180' : ''}`}
                      fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round"
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>

                  {openSubjects[subject] && (
                    <div className="p-4 grid grid-cols-2 md:grid-cols-3 gap-3">
                      {/* چک‌باکس Select All */}
                      <label className="flex items-center gap-2 col-span-full">
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={(e) => handleSelectAllInSubject(subject, e.target.checked)}
                        />
                        <span className="text-sm font-semibold">انتخاب همه</span>
                      </label>

                      {perms.map(p => (
                        <label key={p.id} className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(p.id)}
                            onChange={(e) => handleSelect(p.id, e.target.checked)}
                          />
                          <span className="text-sm">{translatePermission(p.name).split(' ')[0]}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </form>

        {/* مودال انتخاب عکس */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex justify-center items-center">
            <div className="bg-white p-4 rounded-2xl shadow w-8/12 h-8/12 overflow-hidden relative">
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-2 right-2 text-red-600 text-lg"
              >
                ✕
              </button>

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
        )}
      </div>
    </AdminLayout>
  );
}
