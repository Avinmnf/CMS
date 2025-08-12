'use client';
import { useState } from 'react';

export default function PageSpeedChecker() {
  const [url, setUrl] = useState('');
  const [strategy, setStrategy] = useState<'mobile' | 'desktop'>('mobile');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleCheck = async () => {
    if (!url.startsWith('http')) {
      setResult({ error: 'لطفاً یک آدرس معتبر وارد کنید (با http یا https)' });
      return;
    }

    setLoading(true);
    setResult(null);
    try {
      const res = await fetch(
        `/api/pagespeed?url=${encodeURIComponent(url)}&strategy=${strategy}`
      );

      const data = await res.json();

      if (!res.ok) {
        setResult({ error: data.error || 'خطای نامشخص از سرور' });
      } else {
        setResult(data);
      }
    } catch {
      setResult({ error: 'خطا در ارتباط با سرور' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto p-6 bg-white shadow rounded mt-10">
      <h1 className="text-xl font-bold mb-4">بررسی سرعت صفحه</h1>

      <input
        type="text"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="مثلاً https://example.com"
        className="w-full p-2 border rounded mb-4"
      />

      <div className="flex items-center gap-4 mb-4">
        <label>
          <input
            type="radio"
            name="strategy"
            value="mobile"
            checked={strategy === 'mobile'}
            onChange={() => setStrategy('mobile')}
          />{' '}
          موبایل
        </label>
        <label>
          <input
            type="radio"
            name="strategy"
            value="desktop"
            checked={strategy === 'desktop'}
            onChange={() => setStrategy('desktop')}
          />{' '}
          دسکتاپ
        </label>
      </div>

      <button
        onClick={handleCheck}
        disabled={loading}
        className="bg-blue-600 text-white px-4 py-2 rounded"
      >
        {loading ? 'در حال بررسی...' : 'بررسی'}
      </button>

      {result && (
        <div className="mt-6">
          {result.error ? (
            <p className="text-red-600">{result.error}</p>
          ) : (
            <div>
              <p>امتیاز سرعت ({strategy}):</p>
              <div className="text-3xl font-bold text-green-600">
                {Math.round(
                  (result.lighthouseResult?.categories?.performance?.score ?? 0) * 100
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
