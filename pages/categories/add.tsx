import { useState, useEffect } from 'react';
import AdminLayout from "../../layout/AdminLayout";
import TiptapEditor from '../../components/form/editor';
import ComponentCard from '../../components/common/ComponentCard';
import Label from '../../components/form/Label';
import Input from '../../components/form/input/InputField';
import ImageSelector from '@/components/uppy/imageselector';
import Image from 'next/image';
type SelectedMedia = {
  id: string;
  url: string;
  type: "image" | "video";
};
export default function AddPost() {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [description, setDescription] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [canonical, setCanonical] = useState('');
  const [content, setContent] = useState('');
  const [isDeleted, setIsDeleted] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [selectedFolder, setSelectedFolder] = useState('');
  const [uploadedImages, setUploadedImages] = useState<{ url: string, fileName: string }[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedImages, setSelectedImages] = useState<SelectedMedia[]>([]);

  interface Category {
    id: string;
    title: string;
    isActive: boolean;
  }

  const handleSubmit = async () => {
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          title,
          slug,
          seoTitle,
          description,
          seoDescription,
          imageUrl,
          imageAlt,
          canonical,
          content,
          isDeleted,
        }),
      });

      const data = await res.json();

      if (!res.ok || data.message.includes('Error')) {
        setStatus('خطا: ' + (data.message || 'خطای ناشناخته'));
        return;
      }

      setStatus('دسته بندی با موفقیت ثبت شد!');
      // ریست فرم
      setTitle('');
      setSlug('');
      setSeoTitle('');
      setSeoDescription('');
      setImageUrl('');
      setImageAlt('');
      setDescription('');
      setCanonical('');
      setContent('');
      setIsDeleted(false);
      setSelectedImages([]);
    } catch (err) {
      console.error(err);
      setStatus('خطای سرور رخ داد');
    }
  };

  useEffect(() => {
    async function fetchFolders() {
      const res = await fetch('/api/folders');
      if (res.ok) {
        const data = await res.json();
        if (data.folders?.length) {
          setFolders(data.folders);
          setSelectedFolder(data.folders[0]);
        }
      }
    }
    fetchFolders();
  }, []);

  useEffect(() => {
    if (!isModalOpen || !selectedFolder) return;

    async function fetchGalleryData() {
      const res = await fetch(`/api/gallery-images?folder=${encodeURIComponent(selectedFolder)}`);
      const data = await res.json();
      setUploadedImages(data.images || []);
    }

    fetchGalleryData();
  }, [isModalOpen, selectedFolder]);

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6">
        <div className="w-full md:w-3/4">
          <ComponentCard title="">
            <label className='block text-xl font-shabnam mb-6 text-black'>افزودن دسته بندی جدید</label>
            <div className="space-y-6">
              <div>
                <Label className='text-xl text-black font-shabnam'>عنوان</Label>
                <Input name="title" value={title} onChange={(e) => setTitle(e.target.value)} type="text" placeholder="عنوان" />
              </div>
              <div>
                <Label className='text-xl text-black font-shabnam'>آدرس صفحه</Label>
                <Input name="slug" value={slug} onChange={(e) => setSlug(e.target.value)} type="text" placeholder="آدرس صفحه" />
              </div>
              <div>
                <Label className='text-xl text-black font-shabnam'>عنوان سئو</Label>
                <Input type="text" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} placeholder="عنوان سئو" />
              </div>
              <div>
                <Label className='text-xl text-black font-shabnam'>کنونیکال آدرس</Label>
                <Input type="text" value={canonical} onChange={(e) => setCanonical(e.target.value)} placeholder="کنونیکال آدرس" />
              </div>
              <div>
                <Label className='text-xl text-black font-shabnam'>توضیحات پست</Label>
                <textarea
                  placeholder="توضیحات پست"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full mt-1 p-3 rounded-md border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <Label className='text-xl text-black font-shabnam'>توضیحات سئو</Label>
                <textarea
                  placeholder="توضیحات سئو"
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  className="w-full mt-1 p-3 rounded-md border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <Label>
                  <div className="mt-4">
                    <label className="block mb-1 text-xl text-black font-shabnam">محتوا</label>
                    <TiptapEditor value={content} onChange={setContent} />
                  </div>
                </Label>
              </div>
              <Label className='flex flex-col items-center mt-6'>
                <div className="flex justify-center items-center">
                  <button type="button"
                    onClick={handleSubmit}
                    className="px-5 py-3 text-base font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300"
                  >
                    ذخیره دسته بندی
                  </button>
                </div>
                {status && <p className="mt-4 text-sm text-green-600">{status}</p>}
              </Label>
            </div>
          </ComponentCard>
        </div>

        <div className="w-full md:w-1/4">
          <ComponentCard title="" >
            <div className="mb-6 border border-gray-200 p-5 rounded-2xl shadow">
              <p className='font-semibold'>تصویر شاخص</p>

              {imageUrl && (
                <div className="relative mt-3">
                  <Image src={imageUrl} alt="پیش‌ نمایش" width={320} height={340} className="rounded-md w-full" />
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

              {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 z-50 flex justify-center items-center w-full">
                  <div className="bg-white p-4 rounded-2xl shadow  w-8/12 h-8/12 overflow-hidden relative">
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
                      onConfirm={(selected) => {
                        if (selected.length > 0) setImageUrl(selected[0].url);
                        setIsModalOpen(false);
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="mt-4">
                <label className='block mb-1'>توضیح تصویر</label>
                <input
                  type="text"
                  value={imageAlt}
                  onChange={(e) => setImageAlt(e.target.value)}
                  className="w-full p-2 rounded-md border border-gray-300 text-sm"
                />
              </div>
            </div>
          </ComponentCard>
        </div>
      </div>
    </AdminLayout>
  );
}
