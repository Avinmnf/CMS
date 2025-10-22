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
  const [formData, setFormData] = useState({ title: "", link: "", priority: 1, imageUrl: "" });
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

  // --- انتخاب چند اسلاید ---
  const [selectedSlides, setSelectedSlides] = useState<Set<string>>(new Set());
  const [selectAll, setSelectAll] = useState(false);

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
      <ComponentCard title="">
        <div className="flex flex-col lg:flex-row gap-6 relative">
          {/* فرم افزودن اسلاید */}
          <div className="lg:w-1/3 w-full border rounded p-4 bg-gray-25 max-h-[420px] overflow-auto">
            <h3 className="text-xl font-semibold mb-4">افزودن اسلاید جدید</h3>
            <form
              onSubmit={e => { e.preventDefault(); addSlide(); }}
              className="space-y-4"
            >
              <input
                type="text"
                placeholder="عنوان اسلاید"
                className="w-full border p-2 rounded"
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="آدرس سایت"
                className="w-full border p-2 rounded"
                value={formData.link}
                onChange={e => setFormData({ ...formData, link: e.target.value })}
              />
              <input
                type="number"
                placeholder="اولویت نمایش"
                className="w-full border p-2 rounded"
                value={formData.priority}
                onChange={e => setFormData({ ...formData, priority: +e.target.value })}
                min={1}
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 px-4 bg-green-600 text-white rounded-md hover:bg-green-700"
              >
                {loading ? "در حال ارسال..." : "افزودن اسلاید"}
              </button>
            </form>
            {message && !showSuccessMessage && <p className="mt-4 text-sm text-red-600">{message}</p>}
          </div>

          {/* انتخاب یا آپلود تصویر */}
          <div className="lg:w-1/3 border rounded p-4 bg-gray-25 flex flex-col max-h-[420px] overflow-auto ">
            <h3 className="text-xl font-semibold mb-1">انتخاب یا آپلود تصویر</h3>
            {imageUrl ? (
              <div className="relative mt-3 w-full">
                <Image src={imageUrl} width={360} height={380} alt="پیش‌ نمایش" className="rounded-md w-full" />
                <button
                  type="button"
                  onClick={() => setImageUrl("")}
                  className="absolute top-1 right-1 bg-red-600 text-white w-5 h-5 text-sm font-bold flex items-center justify-center hover:bg-red-700 shadow"
                  title="حذف تصویر"
                >
                  &times;
                </button>
              </div>
            ) : (
              <p className="text-gray-500 mt-2">هیچ تصویری انتخاب نشده است.</p>
            )}
            <button
              type="button"
              onClick={() => setIsAddImageModalOpen(true)}
              className="w-full py-2 mt-4 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              انتخاب یا آپلود تصویر
            </button>
            {isAddImageModalOpen && (
              <div className="fixed inset-0 bg-black/50 z-50 flex justify-center items-center w-full">
                <div className="bg-white p-4 rounded-2xl shadow w-10/12 h-10/12 overflow-hidden relative">
                  <button onClick={() => setIsAddImageModalOpen(false)} className="absolute top-2 right-2 text-red-600 text-lg z-50" aria-label="Close modal">✕</button>
                  <ImageSelector
                    folders={folders}
                    selectedFolder={selectedFolder}
                    setSelectedFolder={setSelectedFolder}
                    selectedImages={selectedImages}
                    setSelectedImages={setSelectedImages}
                    setIsModalOpen={setIsAddImageModalOpen}
                    multiple={false}
                    onConfirm={selected => {
                      if (selected.length > 0) setImageUrl(selected[0].url);
                      setIsAddImageModalOpen(false);
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* مرتب‌ سازی اسلایدها */}
          <div className="lg:w-1/3 w-full border rounded p-4 bg-gray-50">
            <h3 className="text-xl font-semibold mb-4">مرتب‌ سازی اسلاید ها</h3>

            {/* انتخاب همه و حذف چند اسلاید */}
            {savedSlides.length > 0 && (
              <div className="flex items-center justify-between mb-2">
                <label className="flex items-center gap-2 text-sm">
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
                  />
                  انتخاب همه
                </label>
                <button
                  className="text-red-600 hover:text-red-800 text-sm px-2 py-1"
                  disabled={selectedSlides.size === 0}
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
                  حذف انتخاب‌ شده‌ ها
                </button>
              </div>
            )}

            {savedSlides.length > 0 ? (
              <DragDropContext onDragEnd={handleDragEnd}>
                <Droppable droppableId="slides">
                  {provided => (
                    <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-3 max-h-[350px] overflow-auto">
                      {savedSlides.map((slide, index) => (
                        <Draggable key={slide.id} draggableId={slide.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              className={`border p-2 rounded bg-white flex flex-col gap-2 ${snapshot.isDragging ? "bg-gray-100 shadow-lg" : ""}`}
                            >
                              <div className="flex items-center space-x-2 relative">
                                <div {...provided.dragHandleProps} className="text-gray-400 cursor-grab pr-2">
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
                                  </svg>
                                </div>

                                {/* checkbox انتخاب اسلاید */}
                                <input
                                  type="checkbox"
                                  className="mr-2"
                                  checked={selectedSlides.has(slide.id)}
                                  onChange={e => {
                                    const newSet = new Set(selectedSlides);
                                    if (e.target.checked) newSet.add(slide.id);
                                    else newSet.delete(slide.id);
                                    setSelectedSlides(newSet);
                                    setSelectAll(newSet.size === savedSlides.length);
                                  }}
                                />

                                {editingSlide?.id === slide.id ? (
                                  <form
                                    onSubmit={e => {
                                      e.preventDefault();
                                      updateSlideAPI(slide.id, { title: editingSlide.title, link: editingSlide.link });
                                      setEditingSlide(null);
                                      fetchSlides();
                                    }}
                                    className="flex flex-col gap-2 w-full"
                                  >
                                    <input className="border p-1 rounded text-sm" value={editingSlide.title} onChange={e => setEditingSlide({ ...editingSlide, title: e.target.value })} />
                                    <input className="border p-1 rounded text-sm" value={editingSlide.link || ""} onChange={e => setEditingSlide({ ...editingSlide, link: e.target.value })} />
                                    <div className="flex gap-2 mt-1">
                                      <button type="submit" className="bg-green-600 text-white text-sm px-2 py-1 rounded">ذخیره</button>
                                      <button type="button" onClick={() => setEditingSlide(null)} className="text-gray-600 text-sm px-2 py-1">لغو</button>
                                    </div>
                                  </form>
                                ) : (
                                  <>
                                    <div className="relative">
                                      <Image src={slide.imageUrl} width={320} height={340} alt={slide.title} className="w-20 h-14 object-cover rounded" />
                                      <button
                                        onClick={() => { setSlideToEditImage(slide); setIsEditImageModalOpen(true); }}
                                        className="absolute top-1 right-1 bg-white bg-opacity-90 hover:bg-opacity-100 text-black p-1 rounded-full shadow"
                                        title="تغییر تصویر"
                                      >
                                        ✎
                                      </button>
                                    </div>
                                    <div className="flex-grow">
                                      <h4 className="font-bold text-sm">{slide.title}</h4>
                                      <p className="text-xs text-gray-500">لینک : {slide.link || "-"}</p>
                                    </div>
                                    <span className="font-bold direction-ltr w-6 text-sm text-gray-700">{index + 1}</span>
                                    <button onClick={() => setEditingSlide(slide)} className="text-blue-600 hover:text-blue-800 text-sm px-2">ویرایش</button>
                                    <button onClick={() => { if (confirm(`آیا از حذف "${slide.title}" مطمئنید؟`)) { deleteSlideAPI(slide.id).then(fetchSlides); } }} className="text-red-600 hover:text-red-800 text-sm px-2">حذف</button>
                                  </>
                                )}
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
              <p className="text-sm text-gray-500">هیچ اسلایدی موجود نیست.</p>
            )}
          </div>
        </div>

        {/* مودال انتخاب تصویر برای ویرایش اسلاید */}
        {isEditImageModalOpen && slideToEditImage && (
          <div className="fixed inset-0 bg-black/50 z-50 flex justify-center items-center w-full">
            <div className="bg-white p-4 rounded-2xl shadow w-10/12 h-10/12 overflow-hidden relative">
              <button onClick={() => { setIsEditImageModalOpen(false); setSlideToEditImage(null); }} className="absolute top-2 right-2 text-red-600 text-lg z-50" aria-label="Close modal">✕</button>
              <ImageSelector
                folders={folders}
                selectedFolder={selectedFolder}
                setSelectedFolder={setSelectedFolder}
                selectedImages={selectedImages}
                setSelectedImages={setSelectedImages}
                setIsModalOpen={setIsEditImageModalOpen}
                multiple={false}
                onConfirm={async selected => {
                  if (selected.length === 0) return;
                  await updateSlideAPI(slideToEditImage.id, { imageUrl: selected[0].url });
                  setSlideToEditImage(null);
                  setIsEditImageModalOpen(false);
                  fetchSlides();
                }}
              />
            </div>
          </div>
        )}
      </ComponentCard>
    </AdminLayout>
  );
}
