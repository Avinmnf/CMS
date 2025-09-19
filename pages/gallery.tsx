'use client'
import { useEffect, useState } from 'react'
import UppyDashboard from '@/components/uppy/uppydashboard'
import AdminLayout from '@/layout/AdminLayout'
import GalleryModal from '@/components/uppy/gallerymodal'
import Image from 'next/image'

export default function GalleryUploader() {
    const [uploadedImages, setUploadedImages] = useState<{ url: string; fileName: string }[]>([])
    const [selectedImage, setSelectedImage] = useState<{ url: string; fileName: string } | null>(null)
    const [folders, setFolders] = useState<string[]>([])
    const [selectedFolder, setSelectedFolder] = useState<string | null>(null)
    const [newFolderName, setNewFolderName] = useState('')
    const [editingFolder, setEditingFolder] = useState<string | null>(null)
    const [editedFolderName, setEditedFolderName] = useState('')

    const loadGallery = async () => {
        try {
            const res = await fetch(
                selectedFolder
                    ? `/api/gallery-images?folder=${encodeURIComponent(selectedFolder)}`
                    : `/api/gallery-images`
            )
            const data = await res.json()
            const images = data.images.map((img: { url: string; id: string }) => ({
                url: img.url,
                fileName: img.url.split('/').pop() || 'image',
            }))
            setUploadedImages(images)
        } catch (err) {
            console.error(err)
        }
    }

    useEffect(() => {
        loadGallery()
    }, [])

    const handleUploaded = (image: { url: string; fileName: string }) => {
        setUploadedImages(prev => [...prev, image])
    }

    const handleDelete = async () => {
        if (!selectedImage) return
        const folderName = selectedImage.url.split('/uploads/')[1]?.split('/')[0] || ''
        const res = await fetch(`/api/delete-gallery-image?file=${selectedImage.fileName}&folder=${folderName}`, {
            method: 'DELETE',
        })
        if (res.ok) {
            setUploadedImages(prev => prev.filter(img => img.fileName !== selectedImage.fileName))
            setSelectedImage(null)
        }
    }

    const copyToClipboard = () => {
        if (selectedImage) navigator.clipboard.writeText(selectedImage.url)
    }
    useEffect(() => {
        async function loadFolders() {
            try {
                const res = await fetch('/api/folders')
                if (res.ok) {
                    const data = await res.json()
                    setFolders(data.folders || [])
                }
            } catch (error) {
                console.error('Failed to load folders', error)
            }
        }
        loadFolders()
    }, [])

    const createFolder = async () => {
        if (!newFolderName.trim()) return
        if (folders.includes(newFolderName)) {
            alert('Folder already exists')
            return
        }

        try {
            const res = await fetch('/api/folders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ folderName: newFolderName }),
            })
            if (res.ok) {
                setFolders(prev => [...prev, newFolderName])
                setSelectedFolder(newFolderName)
                setNewFolderName('')
            } else {
                const errorData = await res.json()
                alert(errorData.error || 'Failed to create folder')
            }
        } catch (error) {
            alert('Failed to create folder')
        }
    }

    const deleteFolder = async (folderName: string) => {
        try {
            const res = await fetch(`/api/folder-delete?folderName=${encodeURIComponent(folderName)}`, {
                method: 'DELETE',
            });

            const data = await res.json();

            if (!res.ok) {
                alert(`Error deleting folder: ${data.error}`);
                return;
            }

            setFolders((prev) => prev.filter((name) => name !== folderName));

            // Optional: Refresh folder list after deletion
            // fetchFolders(); or mutate(), or router.refresh(), etc.
        } catch (err) {
            alert('Failed to delete folder');
            console.error(err);
        }
    };
    const renameFolder = async (oldName: string, newName: string) => {
        if (!newName.trim()) return
        if (folders.includes(newName)) {
            alert('Folder with this name already exists')
            return
        }

        try {
            const res = await fetch('/api/folder-rename', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ renameFrom: oldName, renameTo: newName }),
            })
            if (res.ok) {
                setFolders(prev => prev.map(f => f === oldName ? newName : f))
                if (selectedFolder === oldName) setSelectedFolder(newName)
                setEditingFolder(null)

                // Update image URLs to reflect rename
                setUploadedImages(prevImages =>
                    prevImages.map(img => {
                        if (img.url.includes(`/uploads/${oldName}/`)) {
                            return {
                                ...img,
                                url: img.url.replace(`/uploads/${oldName}/`, `/uploads/${newName}/`),
                            }
                        }
                        return img
                    })
                )

            } else {
                const errorData = await res.json()
                alert(errorData.error || 'Failed to rename folder')
            }
        } catch (error) {
            alert('Failed to rename folder')
        }
    }


    const filteredImages = selectedFolder
        ? uploadedImages.filter(img => img.url.includes(`/uploads/${selectedFolder}/`))
        : uploadedImages

    return (
        <AdminLayout>
            <div className="min-h-screen bg-gray-50 p-6">
                <div className="max-w-7xl mx-auto space-y-8">
                    {/* Folder Management Section */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                            </svg>
                            مدیریت پوشه‌ها
                        </h2>

                        {/* Create New Folder */}
                        <div className="flex gap-3 mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                            <input
                                type="text"
                                value={newFolderName}
                                onChange={e => setNewFolderName(e.target.value)}
                                placeholder="نام پوشه جدید را وارد کنید..."
                                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                            />
                            <button
                                onClick={createFolder}
                                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors duration-200 flex items-center gap-2 whitespace-nowrap"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                </svg>
                                افزودن پوشه
                            </button>
                        </div>

                        {/* Folder Navigation */}
                        <div className="flex gap-3 overflow-x-auto pb-2">
                            <button
                                onClick={() => setSelectedFolder(null)}
                                className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 min-w-[120px] ${selectedFolder === null
                                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                                    : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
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
                                            d="M46.324,52.5H1.565c-1.03,0-1.779-0.978-1.51-1.973l10.166-27.871 
                                            c0.184-0.682,0.803-1.156,1.51-1.156H56.49c1.03,0,1.51,0.984,1.51,1.973L47.834,51.344C47.65,52.026,47.031,52.5,46.324,52.5z"
                                        />
                                        <path
                                            fill="#EBBA16"
                                            d="M50.268,12.5H25l-5-7H1.732C0.776,5.5,0,6.275,0,7.232V49.96
                                            c0.069,0.002,0.138,0.006,0.205,0.01l10.015-27.314c0.184-0.683,0.803-1.156,1.51-1.156H52v-7.268
                                            C52,13.275,51.224,12.5,50.268,12.5z"
                                        />
                                    </svg>
                                </div>
                                <span className="text-sm font-medium">همه تصاویر</span>
                                <span className="text-xs text-gray-500">{uploadedImages.length} تصویر</span>
                            </button>

                            {folders.map(folder => (
                                <div key={folder} className="relative">
                                    {editingFolder === folder ? (
                                        <div className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 border-blue-500 bg-blue-50 min-w-[120px]">
                                            <input
                                                type="text"
                                                value={editedFolderName}
                                                onChange={(e) => setEditedFolderName(e.target.value)}
                                                onBlur={() => renameFolder(folder, editedFolderName)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        renameFolder(folder, editedFolderName)
                                                    } else if (e.key === 'Escape') {
                                                        setEditingFolder(null)
                                                    }
                                                }}
                                                autoFocus
                                                className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                                            />
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => setSelectedFolder(folder)}
                                            className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 min-w-[120px] ${selectedFolder === folder
                                                ? 'border-blue-500 bg-blue-50 text-blue-700'
                                                : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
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
                                                        d="M46.324,52.5H1.565c-1.03,0-1.779-0.978-1.51-1.973l10.166-27.871 
                                                        c0.184-0.682,0.803-1.156,1.51-1.156H56.49c1.03,0,1.51,0.984,1.51,1.973L47.834,51.344C47.65,52.026,47.031,52.5,46.324,52.5z"
                                                    />
                                                    <path
                                                        fill="#EBBA16"
                                                        d="M50.268,12.5H25l-5-7H1.732C0.776,5.5,0,6.275,0,7.232V49.96
                                                        c0.069,0.002,0.138,0.006,0.205,0.01l10.015-27.314c0.184-0.683,0.803-1.156,1.51-1.156H52v-7.268
                                                        C52,13.275,51.224,12.5,50.268,12.5z"
                                                    />
                                                </svg>
                                            </div>
                                            <span className="text-sm font-medium truncate max-w-[100px]" title={folder}>
                                                {folder}
                                            </span>
                                            <span className="text-xs text-gray-500">
                                                {uploadedImages.filter(img => img.url.includes(`/uploads/${folder}/`)).length} تصویر
                                            </span>
                                            <div className="absolute top-1 left-0 right-0 flex justify-between w-full">
                                                <div className="flex justify-beteen w-full">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            deleteFolder(folder)
                                                        }}
                                                        className="p-1 text-gray-500 hover:text-red-500"
                                                    >
                                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                        </svg>
                                                    </button>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            setEditingFolder(folder)
                                                            setEditedFolderName(folder)
                                                        }}
                                                        className="p-1 text-gray-500 hover:text-gray-700"
                                                    >
                                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z" />
                                                        </svg>
                                                    </button>
                                                </div>
                                            </div>
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                    {/* Header Section */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900">مدیریت گالری تصاویر</h1>
                                <p className="text-gray-600 mt-1">آپلود و مدیریت تصاویر در پوشه‌های مختلف</p>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                <span>{uploadedImages.length} تصویر</span>
                            </div>
                        </div>

                        {/* Upload Section */}
                        <div className="bg-gray-50 rounded-lg p-4">
                            <UppyDashboard onUploaded={handleUploaded} folder={selectedFolder} />
                        </div>
                    </div>
                    {/* Gallery Section */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 max-h-[600px] overflow-auto">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                {selectedFolder ? `پوشه: ${selectedFolder}` : 'تمام تصاویر'}
                            </h2>
                            <div className="text-sm text-gray-500">
                                {filteredImages.length} تصویر نمایش داده شده
                            </div>
                        </div>

                        {filteredImages.length === 0 ? (
                            <div className="text-center py-16">
                                <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                <h3 className="text-lg font-medium text-gray-900 mb-2">هیچ تصویری یافت نشد :(</h3>
                                <p className="text-gray-500">
                                    {selectedFolder
                                        ? `در پوشه "${selectedFolder}" تصویری وجود ندارد`
                                        : 'هنوز تصویری آپلود نشده است'
                                    }
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                                {filteredImages.map(({ url, fileName }, idx) => {
                                    const ext = fileName.split('.').pop()?.toLowerCase();
                                    const isVideo = ext === 'mp4' || ext === 'avi' || ext === 'gif';

                                    return (
                                        <div
                                            key={idx}
                                            className="group relative bg-white border-2 border-gray-200 rounded-xl overflow-hidden cursor-pointer transition-all duration-200 hover:border-blue-300 hover:shadow-lg"
                                            onClick={() => setSelectedImage({ url, fileName })}
                                        >
                                            <div className="aspect-square overflow-hidden bg-gray-100">
                                                {isVideo ? (
                                                    <video
                                                        src={url}
                                                        className="w-full h-full object-cover"
                                                        controls
                                                        muted
                                                        loop
                                                    />
                                                ) : (
                                                    <Image
                                                        src={url}
                                                        alt={fileName}
                                                        width={320}
                                                        height={340}
                                                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                                                        loading="lazy"
                                                    />
                                                )}
                                            </div>
                                            <div className="p-3">
                                                <p className="text-xs text-gray-600 truncate font-medium" title={fileName}>
                                                    {fileName}
                                                </p>
                                            </div>

                                            {/* Hover overlay */}
                                            <div className="absolute inset-0 bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 flex items-center justify-center">
                                                <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                                    <div className="bg-white rounded-full p-2 shadow-lg">
                                                        <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                        </svg>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                </div>
            </div>

            {selectedImage && (
                <GalleryModal
                    image={selectedImage}
                    onClose={() => setSelectedImage(null)}
                    onDelete={handleDelete}
                    onCopy={copyToClipboard}
                />
            )}
        </AdminLayout>
    )
}