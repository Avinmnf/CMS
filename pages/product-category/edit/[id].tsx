import React, { useState, useEffect } from 'react';
import AdminLayout from '@/layout/AdminLayout';
import { useRouter } from 'next/router';
import Label from '@/components/form/Label';
import ComponentCard from '@/components/common/ComponentCard';
import TiptapEditor from '@/components/form/editor';
import ImageSelector from '@/components/uppy/imageselector';

type AttributeState = {
  name: string;
  values: string[];
};

const LoadingSpinner = () => (
  <svg
    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    ></circle>
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    ></path>
  </svg>
);

export default function EditProductCategory() {
  const router = useRouter();
  const { id } = router.query;

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [attributes, setAttributes] = useState<AttributeState[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newAttributeName, setNewAttributeName] = useState('');
  const [newAttributeValues, setNewAttributeValues] = useState<Record<number, string>>({});
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState('');
    type SelectedImage = { id: string; url: string };
  
    const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id || typeof id !== 'string') return;

    async function fetchCategory() {
      setLoading(true);
      try {
        const query = `
          query GetCategory($id: ID!) {
            productCategory(where: { id: $id }) {
              id
              title
              slug
              seoTitle
              seoDescription
              description
              imageUrl
              content
              attributes {
                id
                name
                values {
                  id
                  value
                }
              }
            }
          }
        `;

        const res = await fetch('http://localhost:3000/api/graphql', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query,
            variables: { id },
          }),
        });

        const json = await res.json();
        if (json.errors) {
          setError(json.errors[0].message);
          setLoading(false);
          return;
        }

        const cat = json.data.productCategory;
        if (!cat) {
          setError('Category not found.');
          setLoading(false);
          return;
        }

        setTitle(cat.title || '');
        setSlug(cat.slug || '');
        setSeoTitle(cat.seoTitle || '');
        setSeoDescription(cat.seoDescription || '');
        setDescription(cat.description || '');
        setImageUrl(cat.imageUrl || '');
        setContent(cat.content || '');

        if (cat.attributes && Array.isArray(cat.attributes)) {
          const attrs: AttributeState[] = cat.attributes.map((attr: any) => ({
            name: attr.name,
            values: attr.values ? attr.values.map((v: any) => v.value) : [],
          }));
          setAttributes(attrs);
        } else {
          setAttributes([]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchCategory();
  }, [id]);

  useEffect(() => {
    if (message || error) {
      const timer = setTimeout(() => {
        setMessage(null);
        
        setError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message, error]);

  const handleAddAttribute = () => {
    if (!newAttributeName.trim()) {
      setError("Attribute name cannot be empty.");
      return;
    }
    if (attributes.some(attr => attr.name.toLowerCase() === newAttributeName.trim().toLowerCase())) {
      setError("This attribute name already exists.");
      return;
    }
    setAttributes([...attributes, { name: newAttributeName.trim(), values: [] }]);
    setNewAttributeName('');
  };

  const handleRemoveAttribute = (indexToRemove: number) => {
    setAttributes(attributes.filter((_, index) => index !== indexToRemove));
  };

  const handleAddValue = (attrIndex: number) => {
    const valueToAdd = newAttributeValues[attrIndex]?.trim();
    if (!valueToAdd) {
      setError("Value cannot be empty.");
      return;
    }

    const updatedAttributes = [...attributes];
    const targetAttribute = updatedAttributes[attrIndex];

    if (targetAttribute.values.some(v => v.toLowerCase() === valueToAdd.toLowerCase())) {
      setError("This value already exists for the attribute.");
      return;
    }

    targetAttribute.values.push(valueToAdd);
    setAttributes(updatedAttributes);

    setNewAttributeValues({ ...newAttributeValues, [attrIndex]: '' });
  };

  const handleRemoveValue = (attrIndex: number, valueIndexToRemove: number) => {
    const updatedAttributes = [...attributes];
    updatedAttributes[attrIndex].values = updatedAttributes[attrIndex].values.filter((_, index) => index !== valueIndexToRemove);
    setAttributes(updatedAttributes);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      setError("Category title is required.");
      return;
    }
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch('/api/product-test/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          title,
          slug,
          seoTitle,
          seoDescription,
          description,
          imageUrl,
          attributes,
          content,
        }),
      });
      
      

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || 'Failed to update the category.');
      }

      setMessage('Category updated successfully! Redirecting...');
      setTimeout(() => {
        router.push('/product-category');
      }, 2000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unknown error occurred.');
    } finally {
      setLoading(false);
    }
  };
  

  if (loading && !title) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-96">
          <LoadingSpinner />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row gap-6 p-6">
        <div className="w-full md:w-3/4 space-y-6">
          <ComponentCard title="ویرایش دسته بندی محصول">
            {error && (
              <div className="bg-red-100 text-red-700 p-2 rounded mb-4">{error}</div>
            )}
            {message && (
              <div className="bg-green-100 text-green-700 p-2 rounded mb-4">{message}</div>
            )}
            <div>
              <Label className="font-bold text-md">عنوان</Label>
              <input
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                type="text"
                placeholder="عنوان"
                className="w-full rounded-md border border-gray-300 p-2"
              />
            </div>
            <div>
              <Label className="font-bold text-md">آدرس صفحه</Label>
              <input
                name="slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                type="text"
                placeholder="آدرس صفحه"
                className="w-full rounded-md border border-gray-300 p-2"
              />
            </div>
            <div>
              <Label className="font-bold text-md">عنوان سئو</Label>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="عنوان سئو"
                className="w-full rounded-md border border-gray-300 p-2"
              />
            </div>
            <div>
              <Label className="font-bold text-md">توضیحات</Label>
              <textarea
                placeholder="توضیحات پست"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full mt-1 p-2 rounded-md border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              ></textarea>
            </div>
            <div>
              <Label className="font-bold text-md">توضیحات سئو</Label>
              <textarea
                placeholder="توضیحات سئو"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                className="h-11 w-full rounded-lg border appearance-none px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              ></textarea>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-4">
              <p className="text-lg font-semibold text-gray-800">شناسه و ویژگی</p>
              {attributes.map((attr, attrIndex) => (
                <div
                  key={attrIndex}
                  className="p-4 rounded-lg bg-gray-50/70 border border-gray-200 space-y-4"
                >
                  <div className="flex justify-between items-center">
                    <strong className="font-semibold text-gray-800">{attr.name}</strong>
                    <button
                      onClick={() => handleRemoveAttribute(attrIndex)}
                      className="text-gray-400 hover:text-red-600 p-1 rounded-full hover:bg-red-50 transition-colors"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {attr.values.map((val, valIndex) => (
                      <div
                        key={valIndex}
                        className="bg-blue-100 text-blue-800 text-sm font-medium px-3 py-1 rounded-full flex items-center gap-2"
                      >
                        {val}
                        <button
                          onClick={() => handleRemoveValue(attrIndex, valIndex)}
                          className="text-blue-500 hover:text-blue-800 hover:bg-blue-200 rounded-full"
                        >
                          <svg
                            className="w-3 h-3"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={3}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      placeholder="Add new value"
                      value={newAttributeValues[attrIndex] || ''}
                      onChange={(e) =>
                        setNewAttributeValues((p) => ({
                          ...p,
                          [attrIndex]: e.target.value,
                        }))
                      }
                      className="w-full flex-grow border border-gray-300 rounded-md px-3 py-1 text-sm focus:ring-[1px] focus:ring-green-500 focus:border-green-500"
                    />
                    <button
                      onClick={() => handleAddValue(attrIndex)}
                      className="px-3 py-1 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
              <div className="flex w-full items-center gap-2 pt-4 border-t border-gray-100">
                <input
                  placeholder="New attribute name (e.g., Color, Size)"
                  value={newAttributeName}
                  onChange={(e) => setNewAttributeName(e.target.value)}
                  className="flex-grow border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={handleAddAttribute}
                  className="px-5 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
                >
                  افزودن شناسه
                </button>
              </div>
            </div>

            <Label>
              <div className="mt-6">
                <label className="block font-bold text-md mb-1">محتوا</label>
                <TiptapEditor value={content} onChange={setContent} />
              </div>
            </Label>
          </ComponentCard>
        </div>

        <div className="w-full md:w-1/4">
          <div className="mb-6 border border-gray-200 p-5 rounded-2xl ">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">تصویر شاخص</h3>
            {imageUrl ? (
              <div className="relative mt-3">
                <img
                  src={imageUrl}
                  alt="Preview"
                  className="rounded-md w-full cursor-pointer"
                    onClick={() => setIsModalOpen(true)}
                />

                <button
                  type="button"
                   onClick={() => setIsModalOpen(true)} 
                  className="absolute top-2 right-2 bg-red-600 text-white w-6 h-6 rounded-full text-sm font-bold flex items-center justify-center hover:bg-red-700 shadow"
                  title="Remove Image"
                >
                  &times;
                </button>
              </div>
            ) : (
              <div
                 onClick={() => setIsModalOpen(true)} 
                className="w-full h-40 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-500 hover:bg-gray-50 cursor-pointer"
              >
                <svg
                  className="w-8 h-8"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <span>انتخاب تصویر</span>
              </div>
            )}
            <button
              type="button"
               onClick={() => setIsModalOpen(true)} 
              className="w-full py-2 mt-4 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              {imageUrl ? 'Change Image' : 'Select Image'}
            </button>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full flex items-center justify-center px-5 py-3 bg-blue-600 text-white  rounded-lg hover:bg-blue-300 hover:text-gray-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? <LoadingSpinner /> : 'ذخیره تغییرات'}
            </button>
          </div>
        </div>
           {isModalOpen && (
                  <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4">
                    <div className="bg-white p-4 rounded-2xl shadow-xl w-full max-w-6xl h-[90vh] overflow-hidden relative flex flex-col">
                      <div className="flex-shrink-0 flex justify-between items-center p-2 border-b">
                        <h3 className="text-lg font-semibold">Select an Image</h3>
                        <button onClick={() => setIsModalOpen(false)} className="text-red-600 hover:bg-red-100 p-2 rounded-full">
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                      </div>
                      <div className="flex-grow overflow-y-auto">
                        <ImageSelector
                          folders={folders}
                          selectedFolder={selectedFolder}
                          setSelectedFolder={setSelectedFolder}
                          selectedImages={selectedImages}
                          setSelectedImages={setSelectedImages}
                          setIsModalOpen={setIsModalOpen}
                          multiple={true}
                          onConfirm={(selected) => {
                            if (selected.length > 0) setImageUrl(selected[0].url); // <-- note .url here
                            setIsModalOpen(false);
                          }}
                        />
                      </div>
                    </div>
                  </div>
                )}
      </div>
    </AdminLayout>
  );
}
