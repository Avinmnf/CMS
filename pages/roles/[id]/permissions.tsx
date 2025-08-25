'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { fetchPermissions } from '../../api/permissions/fetch';
import { getRoleById, updateRolePermissions } from '../../api/roles';
import AdminLayout from '@/layout/AdminLayout';

interface Permission {
  id: string;
  name: string;
}

export default function RolePermissionsPage() {
  const router = useRouter();
  const { id } = router.query;

  const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [openSubjects, setOpenSubjects] = useState<Record<string, boolean>>({});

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
      coupon:"کوپن",
      rating:"امتیاز",
      discount:"تخفیف",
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
    if (typeof id !== 'string') return;

    const load = async () => {
      try {
        const perms = await fetchPermissions();
        setAllPermissions(perms);

        const response = await getRoleById(id);
        const role = response.role;
        const rolePermIds = (role.permissions || []).map((p: { id: string }) => String(p.id));
        setSelectedIds(rolePermIds);
      } catch (err) {
        console.error('❌ Error loading permissions:', err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id]);

  const handleSelect = (permId: string, checked: boolean) => {
    setSelectedIds(prev =>
      checked ? [...prev, permId] : prev.filter(id => id !== permId)
    );
  };

  const toggleSubject = (subject: string) => {
    setOpenSubjects(prev => ({
      ...prev,
      [subject]: !prev[subject],
    }));
  };

  const handleSelectAllInSubject = (subjectPerms: Permission[], checked: boolean) => {
    const subjectIds = subjectPerms.map(p => p.id);
    setSelectedIds(prev => {
      if (checked) {
        // اضافه کنیم همه‌ی مواردی که نیستن
        const newIds = subjectIds.filter(id => !prev.includes(id));
        return [...prev, ...newIds];
      } else {
        // حذف کنیم همه‌ی موارد همین دسته
        return prev.filter(id => !subjectIds.includes(id));
      }
    });
  };

  const save = async () => {
    if (typeof id !== 'string') return;
    try {
      await updateRolePermissions(id, selectedIds);
      alert('✅ سطوح دسترسی ذخیره شد');
      router.back();
    } catch (err) {
      alert('❌ خطا در ذخیره‌سازی سطح دسترسی');
    }
  };

  if (loading) return <p className="p-4">در حال بارگذاری...</p>;

  const grouped = groupPermissionsBySubject(allPermissions);

  return (
    <AdminLayout>
      <div className="p-4">
        <h2 className="text-2xl font-bold mb-4 text-gray-800">ویرایش سطح دسترسی نقش</h2>

        <div className="max-h-[500px] overflow-y-auto border p-4 rounded bg-white shadow-sm space-y-4">
          {Object.entries(grouped).map(([subject, perms]) => {
            const allSelected = perms.every(p => selectedIds.includes(p.id));
            return (
              <div key={subject} className="border rounded shadow-sm bg-gray-50">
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
                  <div className="p-4 space-y-2">
                    <label className="flex items-center gap-2 mb-2">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={(e) => handleSelectAllInSubject(perms, e.target.checked)}
                      />
                      <span className="text-sm font-semibold">انتخاب همه</span>
                    </label>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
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
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          onClick={save}
          className="mt-6 px-4 py-2 bg-blue-600 text-white rounded"
        >
          ذخیره
        </button>
      </div>
    </AdminLayout>
  );
}
