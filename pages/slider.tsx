"use client";

import { useEffect, useState } from "react";
import AdminLayout from "../layout/AdminLayout";
import ComponentCard from "../components/common/ComponentCard";
import ImageSelector from "../components/uppy/imageselector";
import Image from "next/image";
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
} from "@hello-pangea/dnd";

type Slider = {
  id: string;
  title: string;
  imageUrl: string;
  link?: string;
  priority?: number;
};

type SelectedMedia = {
  id: string;
  url: string;
  type: "image" | "video";
};

export default function AddSliderPage() {
  const [savedSlides, setSavedSlides] = useState<Slider[]>([]);
  const [formData, setFormData] = useState({ 
    title: "", 
    link: "", 
    priority: 1, 
    imageUrl: "" 
  });
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [editingSlide, setEditingSlide] = useState<Slider | null>(null);
  const [isAddImageModalOpen, setIsAddImageModalOpen] = useState(false);
  const [isEditImageModalOpen, setIsEditImageModalOpen] = useState(false);
  const [slideToEditImage, setSlideToEditImage] = useState<Slider | null>(null);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState("");
  const [selectedImages, setSelectedImages] = useState<SelectedMedia[]>([]);
  const [uploadedImages, setUploadedImages] = useState<{ url: string; fileName: string }[]>([]);
  const [selectedSlides, setSelectedSlides] = useState<Set<string>>(new Set());
  const [selectAll, setSelectAll] = useState(false);
  const [activeTab, setActiveTab] = useState<"add" | "manage">("add");

  // --- API FUNCTIONS ---
  const fetchSlides = async () => {
    try {
      const res = await fetch("/api/sliders");
      const data = await res.json();
      const sorted = data.sliders.sort((a: Slider, b: Slider) => (a.priority ?? 0) - (b.priority ?? 0));
      setSavedSlides(sorted);
    } catch (error) {
      console.error(error);
      setMessage("خطا در بارگذاری اسلایدها");
    }
  };

  const addSlide = async () => {
    if (!formData.title || !imageUrl) {
      setMessage("عنوان و تصویر الزامی است");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/sliders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, imageUrl }),
      });
      const data = await res.json();
      setMessage(`✅ اسلاید "${data.createSlider.title}" اضافه شد`);
      setFormData({ title: "", link: "", priority: 1, imageUrl: "" });
      setImageUrl("");
      fetchSlides();
      setShowSuccessMessage(true);
      setTimeout(() => setShowSuccessMessage(false), 3000);
    } catch (error: any) {
      setMessage(`❌ خطا در افزودن اسلاید: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const updateSlideAPI = async (id: string, data: Partial<Slider>) => {
    await fetch("/api/sliders", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, data }),
    });
  };

  const deleteSlideAPI = async (id: string) => {
    await fetch("/api/sliders", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deleteId: id }),
    });
  };

  const updatePrioritiesAPI = async (slides: Slider[]) => {
    await fetch("/api/sliders", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ updatePriorities: slides.map(s => ({ id: s.id, priority: s.priority ?? 1 })) }),
    });
  };

  // --- EFFECTS ---
  useEffect(() => {
    fetchSlides();

    async function fetchFolders() {
      const res = await fetch("/api/folders");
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
    if ((!isAddImageModalOpen && !isEditImageModalOpen) || !selectedFolder) return;

    async function fetchImages() {
      const res = await fetch(`/api/gallery-images?folder=${encodeURIComponent(selectedFolder)}`);
      if (res.ok) {
        const data = await res.json();
        const adaptedImages = (data.images || []).map((img: { id: string; url: string }) => ({
          id: img.id,
          url: img.url,
          fileName: img.url.split("/").pop() || "",
        }));
        setUploadedImages(adaptedImages);
      }
    }
    fetchImages();
  }, [isAddImageModalOpen, isEditImageModalOpen, selectedFolder]);

  // --- DRAG & DROP ---
  const handleDragEnd = async (result: DropResult) => {
    if (!result.destination) return;
    const items = Array.from(savedSlides);
    const [reordered] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reordered);
    setSavedSlides(items);
    await updatePrioritiesAPI(items);
  };

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50/20 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold text-gray-700">
              مدیریت اسلایدر
            </h1>
            <p className="text-gray-600 mt-2">اسلایدهای خود را به صورت حرفه ای مدیریت کنید</p>
          </div>

          {/* Tab Navigation */}
          <div className="flex justify-center mb-8">
            <div className="bg-white rounded-2xl p-1.5 shadow-sm border border-gray-200">
              <button
                onClick={() => setActiveTab("add")}
                className={`px-6 py-3 rounded-xl font-medium transition-all duration-300 ${
                  activeTab === "add"
                    ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-200"
                    : "text-gray-600 hover:text-blue-600"
                }`}
              >
                <span className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  افزودن اسلاید جدید
                </span>
              </button>
              <button
                onClick={() => setActiveTab("manage")}
                className={`px-6 py-3 rounded-xl font-medium transition-all duration-300 ${
                  activeTab === "manage"
                    ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-200"
                    : "text-gray-600 hover:text-blue-600"
                }`}
              >
                <span className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  مدیریت اسلایدها
                </span>
              </button>
            </div>
          </div>

          <ComponentCard title="" className="bg-white border-0 shadow-xl rounded-3xl overflow-hidden">
            {/* Add Slide Section */}
            {activeTab === "add" && (
              <div className="p-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* فرم افزودن اسلاید */}
                  <div className="space-y-6">
                    <div className="text-center lg:text-right">
                      <h3 className="text-2xl font-bold text-gray-900">اسلاید جدید</h3>
                      <p className="text-gray-600 mt-2">اطلاعات اسلاید جدید را وارد کنید</p>
                    </div>
                    
                    <form onSubmit={e => { e.preventDefault(); addSlide(); }} className="space-y-6">
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            عنوان اسلاید
                            <span className="text-red-500 mr-1">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="عنوان جذاب برای اسلاید..."
                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white"
                            value={formData.title}
                            onChange={e => setFormData({ ...formData, title: e.target.value })}
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            آدرس مقصد
                          </label>
                          <input
                            type="text"
                            placeholder="https://example.com"
                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white"
                            value={formData.link}
                            onChange={e => setFormData({ ...formData, link: e.target.value })}
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            اولویت نمایش
                            <span className="text-red-500 mr-1">*</span>
                          </label>
                          <input
                            type="number"
                            placeholder="1"
                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white"
                            value={formData.priority}
                            onChange={e => setFormData({ ...formData, priority: +e.target.value })}
                            min={1}
                            required
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading || !formData.title || !imageUrl}
                        className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-4 rounded-xl hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-semibold shadow-lg shadow-blue-200"
                      >
                        {loading ? (
                          <span className="flex items-center justify-center gap-2">
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            در حال ایجاد اسلاید...
                          </span>
                        ) : (
                          "ایجاد اسلاید جدید"
                        )}
                      </button>
                    </form>

                    {message && !showSuccessMessage && (
                      <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                        {message}
                      </div>
                    )}
                  </div>

                  {/* انتخاب تصویر */}
                  <div className="space-y-6">
                    <div className="text-center lg:text-right">
                      <h3 className="text-2xl font-bold text-gray-900">تصویر اسلاید</h3>
                      <p className="text-gray-600 mt-2">تصویر مورد نظر را انتخاب یا آپلود کنید</p>
                    </div>

                    <div className="border-2 border-dashed border-gray-300 rounded-2xl p-6 bg-gray-50/50 hover:bg-blue-50/50 transition-colors duration-200">
                      {imageUrl ? (
                        <div className="space-y-4">
                          <div className="relative rounded-xl overflow-hidden shadow-lg">
                            <Image 
                              src={imageUrl} 
                              width={400} 
                              height={300} 
                              alt="پیش‌نمایش اسلاید" 
                              className="w-full h-48 object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-200" />
                            <button
                              onClick={() => setImageUrl("")}
                              className="absolute top-3 right-3 bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center hover:bg-red-600 transition-colors duration-200 shadow-lg"
                              title="حذف تصویر"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                          <p className="text-center text-sm text-green-600 font-medium">
                            ✓ تصویر انتخاب شده است
                          </p>
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                          <p className="text-gray-500 mb-4">هنوز تصویری انتخاب نشده است</p>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setIsAddImageModalOpen(true)}
                        className="w-full mt-4 py-3 px-4 bg-white border-2 border-blue-600 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all duration-300 font-semibold shadow-sm"
                      >
                        <span className="flex items-center justify-center gap-2">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          انتخاب تصویر
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Manage Slides Section */}
            {activeTab === "manage" && (
              <div className="p-8">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6">
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900">مدیریت اسلایدها</h3>
                    <p className="text-gray-600 mt-1">اسلایدها را مرتب سازی و مدیریت کنید</p>
                  </div>
                  
                  {/* Bulk Actions */}
                  {savedSlides.length > 0 && (
                    <div className="flex items-center gap-4 mt-4 lg:mt-0">
                      <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                        <input
                          type="checkbox"
                          checked={selectAll}
                          onChange={e => {
                            const checked = e.target.checked;
                            setSelectAll(checked);
                            if (checked) {
                              setSelectedSlides(new Set(savedSlides.map(s => s.id)));
                            } else {
                              setSelectedSlides(new Set());
                            }
                          }}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                        />
                        انتخاب همه
                      </label>
                      
                      {selectedSlides.size > 0 && (
                        <button
                          className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors duration-200 font-medium text-sm shadow-sm"
                          onClick={async () => {
                            if (!confirm(`آیا از حذف ${selectedSlides.size} اسلاید مطمئنید؟`)) return;
                            for (const id of selectedSlides) {
                              await deleteSlideAPI(id);
                            }
                            setSelectedSlides(new Set());
                            setSelectAll(false);
                            fetchSlides();
                          }}
                        >
                          حذف {selectedSlides.size} مورد
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {savedSlides.length > 0 ? (
                  <DragDropContext onDragEnd={handleDragEnd}>
                    <Droppable droppableId="slides">
                      {(provided) => (
                        <div 
                          {...provided.droppableProps} 
                          ref={provided.innerRef} 
                          className="grid gap-4 max-h-[600px] overflow-auto"
                        >
                          {savedSlides.map((slide, index) => (
                            <Draggable key={slide.id} draggableId={slide.id} index={index}>
                              {(provided, snapshot) => (
                                <div
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  className={`relative bg-white rounded-2xl border-2 transition-all duration-300 ${
                                    snapshot.isDragging 
                                      ? 'shadow-2xl border-blue-400 rotate-2 scale-105' 
                                      : 'shadow-sm border-gray-200 hover:shadow-md hover:border-gray-300'
                                  } ${
                                    selectedSlides.has(slide.id) ? 'border-blue-500 bg-blue-50' : ''
                                  }`}
                                >
                                  <div className="p-6">
                                    <div className="flex items-start gap-4">
                                      {/* Drag Handle */}
                                      <div 
                                        {...provided.dragHandleProps}
                                        className="flex-shrink-0 cursor-grab text-gray-400 hover:text-blue-600 transition-colors p-2 rounded-lg hover:bg-blue-50"
                                      >
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
                                        </svg>
                                      </div>

                                      {/* Selection Checkbox */}
                                      <input
                                        type="checkbox"
                                        className="mt-4 flex-shrink-0 w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                                        checked={selectedSlides.has(slide.id)}
                                        onChange={e => {
                                          const newSet = new Set(selectedSlides);
                                          if (e.target.checked) newSet.add(slide.id);
                                          else newSet.delete(slide.id);
                                          setSelectedSlides(newSet);
                                          setSelectAll(newSet.size === savedSlides.length);
                                        }}
                                      />

                                      {/* Slide Image */}
                                      <div className="relative flex-shrink-0">
                                        <Image 
                                          src={slide.imageUrl} 
                                          width={120} 
                                          height={80} 
                                          alt={slide.title} 
                                          className="w-30 h-20 object-cover rounded-xl shadow-sm"
                                        />
                                        <button
                                          onClick={() => { setSlideToEditImage(slide); setIsEditImageModalOpen(true); }}
                                          className="absolute -top-2 -right-2 bg-white border border-gray-300 text-gray-600 w-8 h-8 rounded-full flex items-center justify-center hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all duration-200 shadow-lg"
                                          title="تغییر تصویر"
                                        >
                                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                          </svg>
                                        </button>
                                      </div>

                                      {/* Slide Content */}
                                      <div className="flex-grow min-w-0">
                                        {editingSlide?.id === slide.id ? (
                                          <form
                                            onSubmit={e => {
                                              e.preventDefault();
                                              updateSlideAPI(slide.id, { 
                                                title: editingSlide.title, 
                                                link: editingSlide.link 
                                              });
                                              setEditingSlide(null);
                                              fetchSlides();
                                            }}
                                            className="space-y-3"
                                          >
                                            <input 
                                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm" 
                                              value={editingSlide.title} 
                                              onChange={e => setEditingSlide({ ...editingSlide, title: e.target.value })} 
                                            />
                                            <input 
                                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm" 
                                              value={editingSlide.link || ""} 
                                              onChange={e => setEditingSlide({ ...editingSlide, link: e.target.value })} 
                                              placeholder="لینک اسلاید..."
                                            />
                                            <div className="flex gap-2">
                                              <button type="submit" className="px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors">
                                                ذخیره
                                              </button>
                                              <button 
                                                type="button" 
                                                onClick={() => setEditingSlide(null)} 
                                                className="px-4 py-2 bg-gray-500 text-white text-sm rounded-lg hover:bg-gray-600 transition-colors"
                                              >
                                                لغو
                                              </button>
                                            </div>
                                          </form>
                                        ) : (
                                          <>
                                            <div className="flex items-start justify-between">
                                              <div className="flex-grow min-w-0">
                                                <h4 className="font-bold text-gray-900 text-lg truncate">{slide.title}</h4>
                                                <p className="text-gray-600 text-sm mt-1 truncate">
                                                  {slide.link || "بدون لینک"}
                                                </p>
                                              </div>
                                              <div className="flex items-center gap-2 flex-shrink-0 ml-4">
                                                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                                                  #{index + 1}
                                                </span>
                                              </div>
                                            </div>

                                            {/* Action Buttons */}
                                            <div className="flex gap-2 mt-4">
                                              <button 
                                                onClick={() => setEditingSlide(slide)}
                                                className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors font-medium"
                                              >
                                                ویرایش متن
                                              </button>
                                              <button 
                                                onClick={() => { 
                                                  if (confirm(`آیا از حذف "${slide.title}" مطمئنید؟`)) { 
                                                    deleteSlideAPI(slide.id).then(fetchSlides); 
                                                  } 
                                                }}
                                                className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors font-medium"
                                              >
                                                حذف
                                              </button>
                                            </div>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </Draggable>
                          ))}
                          {provided.placeholder}
                        </div>
                      )}
                    </Droppable>
                  </DragDropContext>
                ) : (
                  <div className="text-center py-16">
                    <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <h4 className="text-lg font-semibold text-gray-900 mb-2">هنوز اسلایدی وجود ندارد</h4>
                    <p className="text-gray-600 mb-4">برای شروع، اولین اسلاید خود را ایجاد کنید</p>
                    <button
                      onClick={() => setActiveTab("add")}
                      className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium"
                    >
                      ایجاد اسلاید جدید
                    </button>
                  </div>
                )}
              </div>
            )}
          </ComponentCard>
        </div>
      </div>

      {/* Image Selection Modals */}
      {(isAddImageModalOpen || isEditImageModalOpen) && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex justify-center items-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-6xl h-[90vh] overflow-hidden relative">
            <button 
              onClick={() => { 
                setIsAddImageModalOpen(false); 
                setIsEditImageModalOpen(false); 
                setSlideToEditImage(null); 
              }} 
              className="absolute top-4 right-4 z-50 w-10 h-10 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors shadow-lg"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            
            <ImageSelector
              folders={folders}
              selectedFolder={selectedFolder}
              setSelectedFolder={setSelectedFolder}
              selectedImages={selectedImages}
              setSelectedImages={setSelectedImages}
              setIsModalOpen={isAddImageModalOpen ? setIsAddImageModalOpen : setIsEditImageModalOpen}
              multiple={false}
              onConfirm={async (selected) => {
                if (selected.length === 0) return;
                
                if (isAddImageModalOpen) {
                  setImageUrl(selected[0].url);
                  setIsAddImageModalOpen(false);
                } else if (isEditImageModalOpen && slideToEditImage) {
                  await updateSlideAPI(slideToEditImage.id, { imageUrl: selected[0].url });
                  setSlideToEditImage(null);
                  setIsEditImageModalOpen(false);
                  fetchSlides();
                }
              }}
            />
          </div>
        </div>
      )}
    </AdminLayout>
  );
}