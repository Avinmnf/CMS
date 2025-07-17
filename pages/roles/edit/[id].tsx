import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import AdminLayout from '../../../layout/AdminLayout';

export default function EditRole() {
  const router = useRouter();
  const { id } = router.query;

  const [roleName, setRoleName] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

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
            }
          }
        `,
        variables: { id },
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.data.role) {
          setRoleName(data.data.role.name);
        }
      })
      .catch((err) => console.error('Error loading role:', err))
      .finally(() => setFetching(false));
  }, [id]);

  const handleSave = async () => {
    if (!roleName.trim()) {
      alert('نام نقش نمی‌تواند خالی باشد');
      return;
    }

    setLoading(true);
    const res = await fetch('/api/roles/create', {
      method: 'PUT', // متد PUT برای ویرایش
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, name: roleName }),
    });

    if (res.ok) {
      alert('نقش با موفقیت ویرایش شد');
      router.push('/roles'); // برگشت به لیست نقش‌ها
    } else {
      const err = await res.json();
      alert('خطا در ویرایش نقش: ' + (err.message || 'Unknown error'));
    }
    setLoading(false);
  };

  if (fetching) return <AdminLayout>در حال بارگذاری اطلاعات نقش...</AdminLayout>;

  return (
    <AdminLayout>
      <div className="max-w-lg mx-auto mt-10 p-4 border rounded shadow">
        <h1 className="text-2xl mb-4">ویرایش نقش</h1>
        <input
          type="text"
          value={roleName}
          onChange={(e) => setRoleName(e.target.value)}
          className="w-full p-2 border rounded mb-4"
          placeholder="نام نقش"
        />
        <button
          onClick={handleSave}
          disabled={loading}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          {loading ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
        </button>
      </div>
    </AdminLayout>
  );
}
