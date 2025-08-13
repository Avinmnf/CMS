'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import AdminLayout from '../../../layout/AdminLayout';
import { fetchPermissions } from '../../api/permissions/fetch';
import ImageSelector from '@/components/uppy/imageselector';
import Image from 'next/image';

interface Permission {
  id: string;
  name: string;
}

export default function EditRole() {
  const router = useRouter();
  const { id } = router.query;

  const [roleName, setRoleName] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [openSubjects, setOpenSubjects] = useState<Record<string, boolean>>({});
  const [loadingPermissions, setLoadingPermissions] = useState(true);

  const [imageUrl, setImageUrl] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState('');
  const [selectedImages, setSelectedImages] = useState<{ id: string; url: string }[]>([]);

  // ترجمه دسترسی‌ها (همانند صفحه Add)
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
      siteseo: 'سئو صفحه',
      organizational: 'سازمانی',
      personalprofile: 'شخصی',
      sociallink: 'شبکه‌اجتماعی',
      chatroom: 'چت',
      message: 'پیام',
    };

    const [action, subject] = key.split(':');
    const actionLabel = actions[action] || action;
    const subjectLabel = subjects[subject] || subject;

    return `${actionLabel} ${subjectLabel}`;
  };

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
    // بارگذاری دسترسی‌ها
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

    // بارگذاری فولدرها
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

  // بارگذاری اطلاعات نقش شامل نام، دسترسی‌ها و تصویر شاخص
  useEffect(() => {
    if (!id) return;

    setFetching(true);

    fetch(process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          query GetRole($id: ID!) {
            role(where: { id: $id }) {
              id
              name
              permissions {
                id
              }
              imageUrl
            }
          }
        `,
        variables: { id },
      }),
    })
      .then(res => res.json())
      .then(data => {
        const role = data.data?.role;
        if (role) {
          setRoleName(role.name);
          // دسترسی‌ها
          setSelectedIds(role.permissions?.map((p: Permission) => p.id) || []);
          // تصویر شاخص
          setImageUrl(role.imageUrl || '');
        }
      })
      .catch(err => console.error('Error loading role:', err))
      .finally(() => setFetching(false));
  }, [id]);

  const groupedPermissions = groupPermissionsBySubject(allPermissions);

  const handleSelect = (permId: string, checked: boolean) => {
    setSelectedIds(prev =>
      checked ? [...prev, permId] : prev.filter(id => id !== permId)
    );
  };

  const handleSelectAllInSubject = (subject: string, checked: boolean) => {
    const permsInSubject = groupedPermissions[subject].map(p => p.id);
    setSelectedIds(prev => {
      if (checked) {
        const newSet = new Set([...prev, ...permsInSubject]);
        return Array.from(newSet);
      } else {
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

  const handleSave = async () => {
    if (!roleName.trim()) {
      alert('نام نقش نمی ‌تواند خالی باشد');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/roles/create', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, name: roleName, permissionIds: selectedIds, imageUrl }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'خطا در ذخیره');
      }

      alert('✅ نقش با موفقیت ویرایش شد');
      router.push('/roles');
    } catch (error) {
      console.error(error);
      alert('خطا در ویرایش نقش');
    } finally {
      setLoading(false);
    }
  };

  if (fetching || loadingPermissions)
    return <AdminLayout><div className="p-4">در حال بارگذاری اطلاعات نقش و دسترسی‌ها...</div></AdminLayout>;

  return (
    <AdminLayout>
      <div className="p-4 max-w-7xl mx-auto">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">ویرایش نقش</h2>

        <div className="flex flex-col md:flex-row gap-6">
          {/* فرم نام نقش */}
          <div className="md:w-1/3 space-y-6 bg-white p-4 rounded shadow-sm">
            <div>
              <label htmlFor="name" className="block text-l text-gray-700 mb-1">
                نام نقش
              </label>
              <input
                id="name"
                type="text"
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                className="w-full border border-gray-300 px-3 py-2 rounded shadow-sm focus:ring focus:ring-blue-500"
                placeholder="مثال: مدیر"
              />
            </div>

            {/* بخش تصویر شاخص */}
            <div>
              <p className="font-semibold text-gray-700 mb-2">تصویر شاخص</p>

              {imageUrl && (
                <div className="relative mt-3">
                  <Image src={imageUrl} width={320} height={340} className="rounded-md w-full" alt="تصویر شاخص" />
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
                onClick={handleSave}
                disabled={loading}
                className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700"
              >
                {loading ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
              </button>
            </div>
          </div>

          {/* لیست دسترسی‌ها */}
       {/* لیست دسترسی‌ها */}
        <div className="md:w-2/3 space-y-5">
          {Object.entries(groupedPermissions).map(([subject, perms]) => {
            const permsByAction: Record<string, Permission> = {};
            perms.forEach(p => {
              const [action] = p.name.split(':');
              permsByAction[action] = p;
            });

            const actions = ['create', 'read', 'update', 'delete'];
            const allPermsInSubject = perms.map(p => p.id);
            const allSelected = allPermsInSubject.every(id => selectedIds.includes(id));

            return (
              <div key={subject} className="border rounded-xl bg-white shadow-sm overflow-hidden">
                {/* عنوان گروه با دکمه آکاردئونی */}
                <button
                  type="button"
                  onClick={() => toggleSubject(subject)}
                  className="w-full flex items-center justify-between px-5 py-4 font-semibold text-gray-800 bg-gray-50 hover:bg-gray-100 transition"
                >
                  <span className="text-base">{translatePermission(`read:${subject}`).split(' ')[1]}</span>
                  <svg
                    className={`w-5 h-5 transition-transform duration-200 ${openSubjects[subject] ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>

                {/* محتوای داخلی */}
                {openSubjects[subject] && (
                  <div className="px-5 py-4 border-t space-y-3">
                    {/* دکمه انتخاب همه */}
                    <div className="w-full">
                      <button
                        type="button"
                        onClick={() => handleSelectAllInSubject(subject, !allSelected)}
                        className={`text-sm font-semibold rounded-lg px-4 py-2 border shadow-sm transition
                          ${allSelected
                            ? 'bg-red-600 text-white hover:bg-red-700 border-red-700'
                            : 'bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-300'}
                        `}
                      >
                        {allSelected ? 'لغو همه' : 'انتخاب همه'}
                      </button>
                    </div>

                    {/* دکمه‌های دسترسی‌ها */}
                    <div className="flex flex-wrap gap-2">
                      {actions.map(action => {
                        const perm = permsByAction[action];
                        if (!perm) return null;

                        const isSelected = selectedIds.includes(perm.id);

                        return (
                          <button
                            key={perm.id}
                            type="button"
                            onClick={() => handleSelect(perm.id, !isSelected)}
                            className={`text-sm font-medium rounded-lg px-4 py-2 border transition shadow-sm
                              ${isSelected
                                ? 'bg-green-600 text-white hover:bg-green-700 border-green-700'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border-gray-300'}
                            `}
                          >
                            {translatePermission(perm.name).split(' ')[0]}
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
