"use client";

import { useState, useEffect } from "react";
import { GraphQLClient, gql } from "graphql-request";
import AdminLayout from "../layout/AdminLayout";
import ComponentCard from "../components/common/ComponentCard";
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
} from "@hello-pangea/dnd";
import ImageSelector from "../components/uppy/imageselector";
import Image from "next/image";
const ADD_SLIDE_MUTATION = gql`
  mutation AddSlider($data: SliderCreateInput!) {
    createSlider(data: $data) {
      id
      title
      imageUrl
      link
      priority
    }
  }
`;
const UPDATE_PRIORITY_MUTATION = gql`
  mutation UpdateSliderPriority($id: ID!, $data: SliderUpdateInput!) {
    updateSlider(where: { id: $id }, data: $data) {
      id
      priority
    }
  }
`;
const UPDATE_SLIDE_MUTATION = gql`
  mutation UpdateSlider($id: ID!, $data: SliderUpdateInput!) {
    updateSlider(where: { id: $id }, data: $data) {
      id
      title
      imageUrl
      link
    }
  }
`;
const DELETE_SLIDE_MUTATION = gql`
  mutation DeleteSlider($id: ID!) {
    deleteSlider(where: { id: $id }) {
      id
    }
  }
`;
const GET_SLIDES_QUERY = gql`
  query {
    sliders {
      id
      title
      imageUrl
      link
      priority
    }
  }
`;
type Slider = {
  id: string;
  title: string;
  imageUrl: string;
  link?: string;
  priority?: number;
};
type AddSliderResponse = {
  createSlider: Slider;
};
type GetSlidersResponse = {
  sliders: Slider[];
};
export default function AddSliderPage() {
  const [imageUrl, setImageUrl] = useState("");
  const [formData, setFormData] = useState({
    title: "",
    link: "",
    priority: 1,
    imageUrl: "",
  });
  const endpoint = "http://localhost:3000/api/graphql";
  const [editingSlide, setEditingSlide] = useState<Slider | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [savedSlides, setSavedSlides] = useState<Slider[]>([]);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [isAddImageModalOpen, setIsAddImageModalOpen] = useState(false);
  const [isEditImageModalOpen, setIsEditImageModalOpen] = useState(false);
  const [slideToEditImage, setSlideToEditImage] = useState<Slider | null>(null);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState("");
  const [selectedImages, setSelectedImages] = useState<{ id: string; url: string }[]>([]);
  const [uploadedImages, setUploadedImages] = useState<{ url: string; fileName: string }[]>([]);
  const client = new GraphQLClient(endpoint);
  const fetchSlides = async () => {
    try {
      const data = await client.request<GetSlidersResponse>(GET_SLIDES_QUERY);
      const sortedSlides = data.sliders.sort(
        (a, b) => (a.priority ?? 0) - (b.priority ?? 0)
      );
      setSavedSlides(sortedSlides);
    } catch (error) {
      console.error("Error loading slides:", error);
      setMessage("خطا در بارگذاری اسلایدها");
    }
  };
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
      const res = await fetch(
        `/api/gallery-images?folder=${encodeURIComponent(selectedFolder)}`
      );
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
  const updatePrioritiesInDB = async (slides: Slider[]) => {
    try {
      for (let i = 0; i < slides.length; i++) {
        const slide = slides[i];
        await client.request(UPDATE_PRIORITY_MUTATION, {
          id: slide.id,
          data: { priority: i + 1 },
        });
      }
      setMessage("✅ اولویت‌ها با موفقیت بروزرسانی شدند.");
    } catch (err: any) {
      setMessage(`❌ خطا در ذخیره اولویت: ${err.message}`);
    }
  };
  const deleteSlide = async (id: string) => {
    try {
      await client.request(DELETE_SLIDE_MUTATION, { id });
      alert("✅ اسلاید با موفقیت حذف شد");
      setSelectedImages((prev) => prev.filter((img) => img.id !== id));
      fetchSlides();
    } catch (error) {
      alert("❌ حذف اسلاید با خطا مواجه شد");
    }
  };
  const updateSlide = async (id: string, data: Partial<Slider>) => {
    try {
      await client.request(UPDATE_SLIDE_MUTATION, { id, data });
      setEditingSlide(null);
      fetchSlides();
    } catch (error: any) {
      alert("❌ خطا در ویرایش: " + error.message);
    }
  };
  const handleDragEnd = async (result: DropResult) => {
    if (!result.destination) return;
    const items = Array.from(savedSlides);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    setSavedSlides(items);
    await updatePrioritiesInDB(items);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl) {
      setMessage("لطفاً یک تصویر آپلود کنید.");
      return;
    }
    setLoading(true);
    setMessage("");
    setShowSuccessMessage(false);
    try {
      const desiredPriority = formData.priority;

      const freshData = await client.request<GetSlidersResponse>(GET_SLIDES_QUERY);
      const sortedSlides = freshData.sliders.sort(
        (a, b) => (a.priority ?? 0) - (b.priority ?? 0)
      );
      const needShift = sortedSlides.some(
        (slide) => slide.priority === desiredPriority
      );

      if (needShift) {
        const toUpdate = sortedSlides
          .filter((slide) => (slide.priority ?? 0) >= desiredPriority)
          .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));

        for (const slide of toUpdate) {
          await client.request(UPDATE_PRIORITY_MUTATION, {
            id: slide.id,
            data: { priority: (slide.priority ?? 0) + 1 },
          });
        }
      }
      const res = await client.request<AddSliderResponse>(ADD_SLIDE_MUTATION, {
        data: {
          title: formData.title,
          link: formData.link,
          priority: desiredPriority,
          imageUrl,
        },
      });
      setMessage(`✅ اسلاید "${res.createSlider.title}" با موفقیت اضافه شد.`);
      await fetchSlides();
      setFormData({ title: "", link: "", priority: 1, imageUrl: "" });
      setImageUrl("");
      setShowSuccessMessage(true);
      setTimeout(() => setShowSuccessMessage(false), 3000);
    } catch (error: any) {
      setMessage(`❌ خطا در افزودن اسلاید: ${error.message}`);
      setShowSuccessMessage(false);
    } finally {
      setLoading(false);
    }
  };
  return (
    <AdminLayout>
      <ComponentCard title="">
        <div className="flex flex-col lg:flex-row gap-6 relative">
          {/* فرم افزودن اسلاید */}
          <div className="lg:w-1/3 w-full border rounded p-4 bg-gray-25 max-h-[420px] overflow-auto">
            <h3 className="text-xl font-semibold mb-4">افزودن اسلاید جدید</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="عنوان اسلاید"
                className="w-full border p-2 rounded"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                required
              />
              <input
                type="text"
                placeholder="آدرس سایت"
                className="w-full border p-2 rounded"
                value={formData.link}
                onChange={(e) =>
                  setFormData({ ...formData, link: e.target.value })
                }
              />
              <input
                type="number"
                placeholder="اولویت نمایش"
                className="w-full border p-2 rounded"
                value={formData.priority}
                onChange={(e) =>
                  setFormData({ ...formData, priority: +e.target.value })
                }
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
            {message && !showSuccessMessage && (
              <p className="mt-4 text-sm text-red-600">{message}</p>
            )}
          </div>
          {/* آپلود تصویر */}
          <div className="lg:w-1/3 border rounded p-4 bg-gray-25 flex flex-col max-h-[420px] overflow-auto ">
            <h3 className="text-xl font-semibold mb-1">انتخاب یا آپلود تصویر</h3>
            {imageUrl ? (
              <div className="relative mt-3 w-full">
                <Image
                  src={imageUrl}
                  width={360}
                  height={380}
                  alt="پیش‌ نمایش"
                  className="rounded-md w-full"
                />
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
                  <button
                    onClick={() => setIsAddImageModalOpen(false)}
                    className="absolute top-2 right-2 text-red-600 text-lg z-50"
                    aria-label="Close modal"
                  >
                    ✕
                  </button>
                  <ImageSelector
                    folders={folders}
                    selectedFolder={selectedFolder}
                    setSelectedFolder={setSelectedFolder}
                    selectedImages={selectedImages}
                    setSelectedImages={setSelectedImages}
                    setIsModalOpen={setIsAddImageModalOpen}
                    multiple={false}
                    onConfirm={(selected) => {
                      if (selected.length > 0) setImageUrl(selected[0].url);
                      setIsAddImageModalOpen(false);
                    }}
                  />
                </div>
              </div>
            )}
          </div>
          {/* مرتب سازی اسلایدها */}
          <div className="lg:w-1/3 w-full border rounded p-4 bg-gray-50">
            <h3 className="text-xl font-semibold mb-4">مرتب‌ سازی اسلاید ها</h3>
            {savedSlides.length > 0 ? (
              <DragDropContext onDragEnd={handleDragEnd}>
                <Droppable droppableId="slides">
                  {(provided) => (
                    <div
                      {...provided.droppableProps}
                      ref={provided.innerRef}
                      className="space-y-3 max-h-[350px] overflow-auto"
                    >
                      {savedSlides.map((slide, index) => (
                        <Draggable
                          key={slide.id}
                          draggableId={slide.id}
                          index={index}
                        >
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              className={`border p-2 rounded bg-white flex flex-col gap-2 ${
                                snapshot.isDragging
                                  ? "bg-gray-100 shadow-lg"
                                  : ""
                              }`}
                            >
                              <div className="flex items-center space-x-2 relative">
                                <div
                                  {...provided.dragHandleProps}
                                  className="text-gray-400 cursor-grab pr-2"
                                >
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    className="h-6 w-6"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M4 8h16M4 16h16"
                                    />
                                  </svg>
                                </div>
                                {editingSlide?.id === slide.id ? (
                                  <form
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      updateSlide(slide.id, {
                                        title: editingSlide.title,
                                        link: editingSlide.link,
                                      });
                                    }}
                                    className="flex flex-col gap-2 w-full"
                                  >
                                    <input
                                      className="border p-1 rounded text-sm"
                                      value={editingSlide.title}
                                      onChange={(e) =>
                                        setEditingSlide({
                                          ...editingSlide,
                                          title: e.target.value,
                                        })
                                      }
                                    />
                                    <input
                                      className="border p-1 rounded text-sm"
                                      value={editingSlide.link || ""}
                                      onChange={(e) =>
                                        setEditingSlide({
                                          ...editingSlide,
                                          link: e.target.value,
                                        })
                                      }
                                    />
                                    <div className="flex gap-2 mt-1">
                                      <button
                                        type="submit"
                                        className="bg-green-600 text-white text-sm px-2 py-1 rounded"
                                      >
                                        ذخیره
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingSlide(null)}
                                        className="text-gray-600 text-sm px-2 py-1"
                                      >
                                        لغو
                                      </button>
                                    </div>
                                  </form>
                                ) : (
                                  <>
                                    <div className="relative">
                                      <Image
                                        src={slide.imageUrl}
                                        width={320}
                                        height={340}
                                        alt={slide.title}
                                        className="w-20 h-14 object-cover rounded"
                                      />
                                      <button
                                        onClick={() => {
                                          setSlideToEditImage(slide);
                                          setIsEditImageModalOpen(true);
                                        }}
                                        className="absolute top-1 right-1 bg-white bg-opacity-90 hover:bg-opacity-100 text-black p-1 rounded-full shadow"
                                        title="تغییر تصویر"
                                      >
                                        <svg
                                          xmlns="http://www.w3.org/2000/svg"
                                          className="w-4 h-4"
                                          fill="none"
                                          viewBox="0 0 24 24"
                                          stroke="currentColor"
                                          strokeWidth={2}
                                        >
                                          <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M15.232 5.232l3.536 3.536M9 11l6.586-6.586a2 2 0 112.828 2.828L11.828 13.828a2 2 0 01-1.414.586H7v-3.414a2 2 0 01.586-1.414z"
                                          />
                                        </svg>
                                      </button>
                                    </div>
                                    <div className="flex-grow">
                                      <h4 className="font-bold text-sm">
                                        {slide.title}
                                      </h4>
                                      <p className="text-xs text-gray-500">
                                        لینک : {slide.link || "-"}
                                      </p>
                                    </div>
                                    <span className="font-bold direction-ltr w-6 text-sm text-gray-700">
                                      {index + 1}
                                    </span>
                                    <button
                                      onClick={() => setEditingSlide(slide)}
                                      className="text-blue-600 hover:text-blue-800 text-sm px-2"
                                    >
                                      ویرایش
                                    </button>
                                    <button
                                      onClick={() => {
                                        if (
                                          confirm(
                                            `آیا از حذف "${slide.title}" مطمئنید؟`
                                          )
                                        ) {
                                          deleteSlide(slide.id);
                                        }
                                      }}
                                      className="text-red-600 hover:text-red-800 text-sm px-2"
                                    >
                                      حذف
                                    </button>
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
              <button
                onClick={() => {
                  setIsEditImageModalOpen(false);
                  setSlideToEditImage(null);
                }}
                className="absolute top-2 right-2 text-red-600 text-lg z-50"
                aria-label="Close modal"
              >
                ✕
              </button>

              <ImageSelector
                folders={folders}
                selectedFolder={selectedFolder}
                setSelectedFolder={setSelectedFolder}
                selectedImages={selectedImages}
                setSelectedImages={setSelectedImages}
                setIsModalOpen={setIsEditImageModalOpen}
                multiple={false}
                onConfirm={async (selected) => {
                  if (selected.length === 0) return;

                  try {
                    await updateSlide(slideToEditImage.id, {
                      imageUrl: selected[0].url,
                    });
                    setSlideToEditImage(null);
                    setIsEditImageModalOpen(false);
                    fetchSlides();
                  } catch (error) {
                    alert("خطا در به‌ روز رسانی تصویر");
                  }
                }}
              />
            </div>
          </div>
        )}
      </ComponentCard>
    </AdminLayout>
  );
}
