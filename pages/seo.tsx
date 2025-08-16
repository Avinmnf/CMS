'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/layout/AdminLayout';
import ImageSelector from '@/components/uppy/imageselector';
import Image from 'next/image';

export default function SeoSettingsPage() {
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [faviconUrl, setFaviconUrl] = useState('');
  const [iconUrl, setIconUrl] = useState('');
  const [seoId, setSeoId] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectingFor, setSelectingFor] = useState<'favicon' | 'icon' | null>(null);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string>('');
  const [selectedImages, setSelectedImages] = useState<{ id: string; url: string }[]>([]);

  // دریافت فولدرها
  useEffect(() => {
    async function fetchFolders() {
      try {
        const res = await fetch('/api/folders');
        const data = await res.json();
        const folderNames = data.folders ?? [];
        setFolders(folderNames);
        if (folderNames.length > 0) setSelectedFolder(folderNames[0]);
      } catch (error) {
        console.error('خطا در دریافت فولدرها:', error);
      }
    }
    fetchFolders();
  }, []);

  // دریافت اطلاعات سئو از سرور
  useEffect(() => {
    async function fetchSeoData() {
      try {
<<<<<<< HEAD
        const res = await fetch('/api/seo');
        const data = await res.json();
        if (data.seo) {
          const seo = data.seo;
=======
        const res = await fetch(process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query }),
        });
        const result = await res.json();
        if (result.data?.siteSEOs?.length > 0) {
          const seo = result.data.siteSEOs[0];
>>>>>>> 89c955fce0c7f1efc3e4c81cce06e80b2f93bf15
          setSeoId(seo.id);
          setMetaTitle(seo.metaTitle || '');
          setMetaDescription(seo.metaDescription || '');
          setFaviconUrl(seo.faviconUrl || '');
          setIconUrl(seo.iconUrl || '');
        }
      } catch (err) {
        console.error('خطا در دریافت اطلاعات سئو', err);
      }
    }
    fetchSeoData();
  }, []);

  const handleConfirm = (images: { id: string; url: string }[]) => {
    if (images.length === 0) return;
    const url = images[0].url;
    if (selectingFor === 'favicon') setFaviconUrl(url);
    else if (selectingFor === 'icon') setIconUrl(url);
    setIsModalOpen(false);
    setSelectingFor(null);
  };

  const handleRemoveImage = (type: 'favicon' | 'icon') => {
    if (type === 'favicon') setFaviconUrl('');
    else if (type === 'icon') setIconUrl('');
  };

  // ذخیره‌سازی اطلاعات سئو
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/seo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: seoId, metaTitle, metaDescription, faviconUrl, iconUrl }),
      });
      const result = await res.json();
      if (res.ok) {
        alert('✅ تنظیمات با موفقیت ذخیره شد!');
        if (!seoId) setSeoId(result.seo.id);
      } else {
        console.error(result.errors);
        alert('❌ خطا در ذخیره‌سازی اطلاعات');
      }
    } catch (error) {
      console.error(error);
      alert('❌ خطا در ارتباط با سرور');
    }
  };

  return (
    <AdminLayout>
      <h2 className="p-4 text-xl font-bold">سئو صفحه</h2>
      <div className="border-b border-gray-300 mb-6"></div>
      <form onSubmit={handleSubmit} className="w-full max-w-5xl p-6 rounded">
        <div className="flex flex-col md:flex-row gap-8 items-start justify-between">
          <div className="flex-1 space-y-6">
            <div>
              <label className="font-bold text-lg block mb-1">عنوان سئو</label>
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                required
                className="w-full border p-2"
              />
            </div> 
            <div>
              <label className="font-bold text-lg block mb-1">توضیحات متا</label>
              <textarea
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                className="w-full border p-2 h-24"
              />
            </div>
          </div>

          {/* Favicon */}
          <div className="w-48 h-48 flex flex-col items-center justify-center relative font-bold text-sm bg-gray-100 rounded">
            {faviconUrl ? (
              <>
                <Image src={faviconUrl} width={320} height={340} alt="Favicon" className="h-20" />
                <button
                  type="button"
                  onClick={() => handleRemoveImage('favicon')}
                  className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-6 h-6 text-xs"
                >×</button>
              </>
            ) : <span>FAV ICON</span>}
            <button
              type="button"
              className="text-blue-600 text-sm underline mt-2"
              onClick={() => { setSelectingFor('favicon'); setIsModalOpen(true); setSelectedImages(faviconUrl ? [{ id: faviconUrl, url: faviconUrl }] : []); }}
            >
              انتخاب Favicon
            </button>
          </div>

          {/* Icon */}
          <div className="w-48 h-48 flex flex-col items-center justify-center relative font-bold text-sm bg-gray-100 rounded">
            {iconUrl ? (
              <>
                <Image width={320} height={340} src={iconUrl} alt="Icon" className="h-20" />
                <button
                  type="button"
                  onClick={() => handleRemoveImage('icon')}
                  className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-6 h-6 text-xs"
                >×</button>
              </>
            ) : <span>ICON</span>}
            <button
              type="button"
              className="text-blue-600 text-sm underline mt-2"
              onClick={() => { setSelectingFor('icon'); setIsModalOpen(true); setSelectedImages(iconUrl ? [{ id: iconUrl, url: iconUrl }] : []); }}
            >
              انتخاب Icon
            </button>
          </div>
        </div>

        <div className="mt-8">
          <button
            type="submit"
            className="bg-blue-600 mt-2 mx-auto block text-white px-8 py-2 font-bold rounded hover:bg-blue-700 transition"
          >
            ذخیره
          </button>
        </div>
      </form>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex justify-center items-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-5xl w-full h-[80vh] flex flex-col">
            <div className="flex justify-between items-center p-4 ">
              <h3 className="text-lg font-semibold">{selectingFor === 'favicon' ? 'انتخاب Favicon' : 'انتخاب Icon'}</h3>
              <button
                onClick={() => { setIsModalOpen(false); setSelectingFor(null); }}
                className="text-red-600 hover:bg-red-100 p-2 rounded-full"
                aria-label="بستن مودال"
              >
                ×
              </button>
            </div>
            <div className="flex-grow overflow-auto p-4">
              <ImageSelector
                folders={folders}
                selectedFolder={selectedFolder}
                setSelectedFolder={setSelectedFolder}
                selectedImages={selectedImages}
                setSelectedImages={setSelectedImages}
                setIsModalOpen={setIsModalOpen}
                multiple={false}
                onConfirm={handleConfirm}
              />
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
