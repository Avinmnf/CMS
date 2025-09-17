'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/layout/AdminLayout';

export default function RobotsSettings() {
  const [siteUrl, setSiteUrl] = useState('');
  const [disallowPaths, setDisallowPaths] = useState<string[]>([]);
  const [newPath, setNewPath] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    // گرفتن تنظیمات از API یا GraphQL
    fetch('/api/seo-settings')
      .then(res => res.json())
      .then(data => {
        setSiteUrl(data.siteUrl || '');
        setDisallowPaths(data.disallowPaths || []);
      });
  }, []);

  const addPath = () => {
    if (newPath && !disallowPaths.includes(newPath)) {
      setDisallowPaths([...disallowPaths, newPath]);
      setNewPath('');
    }
  };

  const removePath = (path: string) => {
    setDisallowPaths(disallowPaths.filter(p => p !== path));
  };

  const saveSettings = async () => {
    const res = await fetch('/api/seo-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ siteUrl, disallowPaths }),
    });
    if (res.ok) setMessage('✅ ذخیره شد');
    else setMessage('❌ خطا در ذخیره');
  };

  return (
    <AdminLayout>
      <div className="p-4 max-w-xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">تنظیمات robots.txt</h1>
        <div className="mb-4">
          <label className="block mb-1">آدرس سایت</label>
          <input
            type="text"
            value={siteUrl}
            onChange={e => setSiteUrl(e.target.value)}
            className="border p-2 w-full rounded"
          />
        </div>

        <div className="mb-4">
          <label className="block mb-1">مسیرهای Disallow</label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={newPath}
              onChange={e => setNewPath(e.target.value)}
              className="border p-2 w-full rounded"
            />
            <button onClick={addPath} className="bg-blue-600 text-white px-4 rounded">
              اضافه
            </button>
          </div>

          <ul className="list-disc pl-5">
            {disallowPaths.map((p) => (
              <li key={p} className="flex justify-between items-center">
                {p}
                <button onClick={() => removePath(p)} className="text-red-600">
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>

        <button
          onClick={saveSettings}
          className="bg-green-600 text-white px-6 py-2 rounded block mx-auto"
        >
          ذخیره تنظیمات
        </button>
        {message && <p className="mt-2 text-center">{message}</p>}
      </div>
    </AdminLayout>
  );
}
