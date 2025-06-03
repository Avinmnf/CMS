'use client';

import { useState } from 'react';
import AdminLayout from '../../layout/AdminLayout';
import { useRouter } from 'next/navigation';

export default function NewMenuPage() {
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return alert('لطفاً عنوان منو را وارد کنید.');

    setSaving(true);

    // اینجا بعداً باید API ذخیره سازی اضافه کنی
    // فعلاً فقط شبیه سازی ذخیره و برگشت به صفحه فهرست:
   // جایگزین شبیه‌سازی قبلی:
await fetch('/api/menus', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title }),
    });
    router.push('/menu?refresh=true');

      };

  return (
    <AdminLayout>
      <div className="p-8 max-w-md mx-auto">
        <h1 className="text-2xl font-bold mb-6">افزودن منوی جدید</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="title" className="block mb-1 font-medium">
              عنوان منو
            </label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="مثلاً: منوی اصلی"
              disabled={saving}
              autoFocus
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={saving}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'در حال ذخیره...' : 'ذخیره'}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}
