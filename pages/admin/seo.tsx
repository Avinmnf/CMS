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
  const endpoint = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectingFor, setSelectingFor] = useState<'favicon' | 'icon' | null>(null);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string>('');
  const [selectedImages, setSelectedImages] = useState<{ id: string; url: string }[]>([]);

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

  useEffect(() => {
    async function fetchSeoData() {
      const query = `
        query {
          siteSEOs {
            id
            metaTitle
            metaDescription
            faviconUrl
            iconUrl
          }
        }
      `;

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query }),
        });
        const result = await res.json();
        if (result.data?.siteSEOs?.length > 0) {
          const seo = result.data.siteSEOs[0];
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
    if (selectingFor === 'favicon') {
      setFaviconUrl(url);
    } else if (selectingFor === 'icon') {
      setIconUrl(url);
    }
    setIsModalOpen(false);
    setSelectingFor(null);
  };

  const handleRemoveImage = (type: 'favicon' | 'icon') => {
    if (type === 'favicon') setFaviconUrl('');
    else if (type === 'icon') setIconUrl('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const mutation = seoId
      ? `
        mutation UpdateSiteSEO(
          $id: ID!,
          $metaTitle: String!,
          $metaDescription: String,
          $faviconUrl: String,
          $iconUrl: String
        ) {
          updateSiteSEO(
            where: { id: $id }
            data: {
              metaTitle: $metaTitle,
              metaDescription: $metaDescription,
              faviconUrl: $faviconUrl,
              iconUrl: $iconUrl
            }
          ) {
            id
          }
        }
      `
      : `
        mutation CreateSiteSEO(
          $metaTitle: String!,
          $metaDescription: String,
          $faviconUrl: String,
          $iconUrl: String
        ) {
          createSiteSEO(data: {
            metaTitle: $metaTitle,
            metaDescription: $metaDescription,
            faviconUrl: $faviconUrl,
            iconUrl: $iconUrl
          }) {
            id
          }
        }
      `;

    const variables = {
      id: seoId,
      metaTitle,
      metaDescription,
      faviconUrl,
      iconUrl,
    };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: mutation, variables }),
      });
      const result = await response.json();
      if (result.errors) {
        console.error(result.errors);
        alert('خطا در ذخیره ‌سازی اطلاعات');
      } else {
        alert('تنظیمات با موفقیت ذخیره شد!');
        if (!seoId) {
          const newId = result.data.createSiteSEO?.id;
          setSeoId(newId);
        }
      }
    } catch (error) {
      console.error(error);
      alert('خطا در ارتباط با سرور');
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

          <div className="flex flex-row gap-6 items-center">
            <div className="w-32 h-32 flex flex-col items-center justify-center relative font-bold text-sm bg-gray-100 rounded">
              {faviconUrl ? (
                <>
                  <Image src={faviconUrl} alt="Favicon" className="h-10" />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage('favicon')}
                    className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 text-xs"
                  >
                    ×
                  </button>
                </>
              ) : (
                <span>FAV ICON</span>
              )}
              <button
                type="button"
                className="text-blue-600 text-sm underline mt-2"
                onClick={() => {
                  setSelectingFor('favicon');
                  setIsModalOpen(true);
                  setSelectedImages(faviconUrl ? [{ id: faviconUrl, url: faviconUrl }] : []);
                }}
              >
                انتخاب Favicon
              </button>
            </div>

            <div className="w-32 h-32 flex flex-col items-center justify-center relative font-bold text-sm bg-gray-100 rounded">
              {iconUrl ? (
                <>
                  <Image src={iconUrl} alt="Icon" className="h-10" />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage('icon')}
                    className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 text-xs"
                  >
                    ×
                  </button>
                </>
              ) : (
                <span>ICON</span>
              )}
              <button
                type="button"
                className="text-blue-600 text-sm underline mt-2"
                onClick={() => {
                  setSelectingFor('icon');
                  setIsModalOpen(true);
                  setSelectedImages(iconUrl ? [{ id: iconUrl, url: iconUrl }] : []);
                }}
              >
                انتخاب Icon
              </button>
            </div>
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
              <h3 className="text-lg font-semibold">
                {selectingFor === 'favicon' ? 'انتخاب Favicon' : 'انتخاب Icon'}
              </h3>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setSelectingFor(null);
                }}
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