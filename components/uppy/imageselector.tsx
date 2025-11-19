"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";

const FullUppyDashboard = dynamic(() => import("./uppydashboard"), {
  ssr: false,
});

type SelectedMedia = {
  id: string;
  url: string;
  type: "image" | "video";
};

type ImageSelectorProps = {
  folders: string[];
  selectedFolder: string;
  setSelectedFolder: (folder: string) => void;
  selectedImages: SelectedMedia[];
  setSelectedImages: React.Dispatch<React.SetStateAction<SelectedMedia[]>>;
  setIsModalOpen: (open: boolean) => void;
  multiple?: boolean;
  onConfirm?: (selected: SelectedMedia[]) => void;
};

export default function ImageSelector({
  folders,
  selectedFolder,
  setSelectedFolder,
  selectedImages,
  setSelectedImages,
  setIsModalOpen,
  multiple = false,
  onConfirm,
}: ImageSelectorProps) {
  const [uploadedFiles, setUploadedFiles] = useState<
    { id: string; url: string; fileName: string; createdAt: string }[]
  >([]);
  const [refreshFlag, setRefreshFlag] = useState(false);

  useEffect(() => {
    if (!selectedFolder) return;

    async function fetchImages() {
      const url =
        selectedFolder && selectedFolder !== "root"
          ? `/api/gallery-images?folder=${encodeURIComponent(selectedFolder)}`
          : `/api/gallery-images`;
      try {
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          const adapted = data.images
            .filter((file: { url?: string }) => !!file.url)
            .map((file: { id: string; url: string; createdAt: string }) => ({
              id: file.id,
              url: file.url,
              fileName: file.url.split("/").pop() || "",
              createdAt: file.createdAt,
            }))
            .sort(
              (a: { createdAt: string }, b: { createdAt: string }) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            );
          setUploadedFiles(adapted);
        }
      } catch (error) {
        console.error("Failed to fetch images:", error);
      }
    }

    fetchImages();
  }, [selectedFolder, refreshFlag]);

  function handleUploadSuccess() {
    setRefreshFlag((prev) => !prev);
  }

  function handleMediaClick(file: {
    id: string;
    url: string;
    fileName: string;
  }) {
    const ext = file.fileName.split(".").pop()?.toLowerCase();
    const isVideo = ["mp4", "avi", "mov", "mkv", "gif"].includes(ext || "");
    const media: SelectedMedia = {
      id: file.id,
      url: file.url,
      type: isVideo ? "video" : "image",
    };

    if (multiple) {
      setSelectedImages((prev) =>
        prev.find((m) => m.id === file.id)
          ? prev.filter((m) => m.id !== file.id)
          : [...prev, media]
      );
    } else {
      setSelectedImages([media]);
      if (onConfirm) {
        onConfirm([media]);
      } else {
        setIsModalOpen(false);
      }
    }
  }

  function confirmSelection() {
    if (onConfirm) {
      onConfirm(selectedImages);
    }
    setIsModalOpen(false);
  }

  return (
    <div className="flex w-full h-[700px] gap-4">
      {/* Upload section */}
      <div className="w-1/3 rounded-xl p-4 overflow-hidden">
        <h2 className="text-lg font-semibold mb-4">آپلود تصویر / ویدیو</h2>
        <FullUppyDashboard
          folder={selectedFolder}
          onUploaded={handleUploadSuccess}
        />
      </div>

      {/* Gallery section */}
      <div className="w-2/3 overflow-auto">
        <div className="flex items-center justify-between mb-4 pl-4">
          <h1 className="text-2xl font-bold text-gray-900">مدیریت فایل‌ها</h1>
          <div className="flex items-center">
            {multiple && (
              <div className="p-4 flex justify-end">
                <button
                  onClick={confirmSelection}
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
                >
                  تأیید انتخاب ({selectedImages.length})
                </button>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <span>{uploadedFiles.length} فایل</span>
            </div>
          </div>
        </div>

        {/* Folder Buttons */}
        <div className="mb-4 flex gap-3 px-4 overflow-auto sticky">
          <button
            key="root"
            onClick={() => setSelectedFolder("root")}
            className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 min-w-[120px] ${
              selectedFolder === "root"
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
            }`}
          >
            <div className="w-12 h-12 flex items-center justify-center">
              <svg
                className="w-10 h-10"
                viewBox="0 0 58 58"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
              >
                <path
                  fill="#EFCE4A"
                  d="M46.324,52.5H1.565c-1.03,0-1.779-0.978-1.51-1.973l10.166-27.871 c0.184-0.682,0.803-1.156,1.51-1.156H56.49c1.03,0,1.51,0.984,1.51,1.973L47.834,51.344C47.65,52.026,47.031,52.5,46.324,52.5z"
                />
                <path
                  fill="#EBBA16"
                  d="M50.268,12.5H25l-5-7H1.732C0.776,5.5,0,6.275,0,7.232V49.96 c0.069,0.002,0.138,0.006,0.205,0.01l10.015-27.314c0.184-0.683,0.803-1.156,1.51-1.156H52v-7.268 C52,13.275,51.224,12.5,50.268,12.5z"
                />
              </svg>
            </div>
            <span className="text-sm font-medium">همه تصاویر</span>
          </button>

          {folders.map((folder) => (
            <button
              key={folder}
              onClick={() => setSelectedFolder(folder)}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 min-w-[120px] ${
                selectedFolder === folder
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
              }`}
            >
              <div className="w-12 h-12 flex items-center justify-center">
                <svg
                  className="w-10 h-10"
                  viewBox="0 0 58 58"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                >
                  <path
                    fill="#EFCE4A"
                    d="M46.324,52.5H1.565c-1.03,0-1.779-0.978-1.51-1.973l10.166-27.871 c0.184-0.682,0.803-1.156,1.51-1.156H56.49c1.03,0,1.51,0.984,1.51,1.973L47.834,51.344C47.65,52.026,47.031,52.5,46.324,52.5z"
                  />
                  <path
                    fill="#EBBA16"
                    d="M50.268,12.5H25l-5-7H1.732C0.776,5.5,0,6.275,0,7.232V49.96 c0.069,0.002,0.138,0.006,0.205,0.01l10.015-27.314c0.184-0.683,0.803-1.156,1.51-1.156H52v-7.268 C52,13.275,51.224,12.5,50.268,12.5z"
                  />
                </svg>
              </div>
              <span className="text-sm font-medium">{folder}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Files Grid */}
        <div className="p-4 m-2 overflow-auto max-h-[480px]">
          <div className="grid grid-cols-4 gap-4">
            {uploadedFiles.map((file) => {
              const ext = file.fileName.split(".").pop()?.toLowerCase();
              const isVideo = ["mp4", "avi", "mov", "mkv", "gif"].includes(
                ext || ""
              );

              return (
                <div
                  key={file.id}
                  className={`cursor-pointer border-2 rounded overflow-hidden ${
                    selectedImages.some((selected) => selected.id === file.id)
                      ? "border-blue-500"
                      : "border-transparent"
                  }`}
                  onClick={() => handleMediaClick(file)}
                >
                  {isVideo ? (
                    <video
                      src={file.url}
                      className="w-full h-40 object-cover"
                      controls
                    />
                  ) : (
                    <img
                      src={file.url}
                      alt={file.fileName}
                      className="w-full h-40 object-cover"
                    />
                  )}
                  <div className="text-sm p-2 text-center truncate">
                    {file.fileName}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
