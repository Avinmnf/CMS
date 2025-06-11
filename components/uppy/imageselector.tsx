import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import FolderGallery from "./foldergallery";

const FullUppyDashboard = dynamic(() => import("./uppydashboard"), { ssr: false });

type ImageSelectorProps = {
    folders: string[];
    selectedFolder: string;
    setSelectedFolder: (folder: string) => void;
    uploadedImages: { url: string; fileName: string }[];
    setSelectedImageUrl: (url: string) => void;
    setIsModalOpen: (open: boolean) => void;
};


export default function ImageSelector({
    selectedFolder,
    setSelectedFolder,
    setSelectedImageUrl,
    setIsModalOpen,
}: ImageSelectorProps) {
    const [folders, setFolders] = useState<string[]>([]);
    const [uploadedImages, setUploadedImages] = useState<{ url: string; fileName: string }[]>([]);
    const [refreshFlag, setRefreshFlag] = useState(false);

    useEffect(() => {
        async function fetchFolders() {
            const res = await fetch('/api/folders');
            if (res.ok) {
                const data = await res.json();
                setFolders(data.folders || []);
                if (!selectedFolder && data.folders?.length) {
                    setSelectedFolder(data.folders[0]);
                }
            }
        }
        fetchFolders();
    }, [setSelectedFolder]);

    useEffect(() => {
        async function fetchImages() {
            if (!selectedFolder) {
                console.log('No selected folder yet, skipping fetch images');
                return;
            }
            const url = `/api/gallery-images?folder=${encodeURIComponent(selectedFolder)}`;
            console.log('Fetching images from:', url);

            try {
                const res = await fetch(url);
                if (res.ok) {
                    const data = await res.json();
                    console.log('Images data:', data);
                    const adaptedImages = data.images.map((url: string) => ({
                        url,
                        fileName: url.split('/').pop() || '',
                    }));
                    setUploadedImages(adaptedImages);
                } else {
                    console.error('Image fetch failed:', res.status, res.statusText);
                }
            } catch (error) {
                console.error('Failed to fetch images:', error);
            }
        }
        fetchImages();
    }, [selectedFolder, refreshFlag]);

    function handleUploadSuccess() {
        setRefreshFlag(prev => !prev); // triggers re-fetch after upload
    }

    function handleImageSelect(url: string) {
        setSelectedImageUrl(url);
        setIsModalOpen(false);
    }
    return (
        <div className="flex w-full h-[700px] gap-4">
            {/* Left side: uploader */}
            <div className="w-1/3  rounded-xl p-4 overflow-hidden">
                <h2 className="text-lg font-semibold mb-4">آپلود تصویر</h2>
                <FullUppyDashboard folder={selectedFolder} onUploaded={handleUploadSuccess} />
            </div>
            {/* Right side: gallery */}
            <div className="w-2/3 overflow-auto">
                <div className="flex items-center justify-between mb-4 pl-4">
                    <h1 className="text-2xl font-bold text-gray-900">مدیریت تصاویر</h1>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>{uploadedImages.length} تصویر</span>
                    </div>
                </div>
                <FolderGallery
                    folders={folders}
                    selectedFolder={selectedFolder}
                    setSelectedFolder={setSelectedFolder}
                    images={uploadedImages}
                    onImageSelect={handleImageSelect}
                />
            </div>
        </div>
    );

}
