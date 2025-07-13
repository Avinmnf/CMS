'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import AdminLayout from '@/layout/AdminLayout';

export default function PageView() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const title = searchParams.get('title');
  const type = searchParams.get('type') || 'post'; // 👈 اضافه شد: نوع صفحه

  const [viewCount, setViewCount] = useState<number | null>(null);
  const hasTracked = useRef(false);

  // 👈 بر اساس نوع صفحه URL بساز
  const url = type === 'product' ? `/products/${id}` : `/posts/${id}`;

  // فقط یک‌بار بازدید ثبت کن
  useEffect(() => {
    if (!id || hasTracked.current) return;

    hasTracked.current = true;

    fetch('/api/track-page-view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, title }),
    })
      .then(() => console.log('✅ بازدید ثبت شد'))
      .catch((err) => console.error('❌ خطا در ثبت بازدید:', err));
  }, [id, title, url]);

  // گرفتن تعداد بازدید
  useEffect(() => {
    if (!id) return;

    const fetchViews = async () => {
      try {
        const res = await fetch('/api/page-views-report');
        const data = await res.json();
        console.log('📊 تعداد بازدیدها:', data);
        setViewCount(data[url] ? data[url].count : 0);
      } catch (err) {
        console.error('❌ خطا در دریافت بازدیدها:', err);
      }
    };

    fetchViews();
  }, [id, url]);

  return (
    <AdminLayout>
      <div className="p-10">
        <h1 className="text-xl font-bold mb-4">
          👁 نمایش {type === 'product' ? 'محصول' : 'پست'}
        </h1>
        <p>آیدی: {id} </p>
        <p>عنوان: {title}</p>
        <p className="mt-4 text-green-700 font-semibold">
          تعداد بازدید ها: {viewCount !== null ? viewCount : 'در حال بارگذاری...'}
        </p>
      </div>
    </AdminLayout>
  );
}
