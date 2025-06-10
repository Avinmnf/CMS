'use client'
import { useEffect, useState } from 'react'
import UppyDashboard from '@/components/uppy/uppydashboard'
import AdminLayout from '@/layout/AdminLayout'
import GalleryModal from '@/components/uppy/gallerymodal'

export default function GalleryUploader() {
    const [uploadedImages, setUploadedImages] = useState<{ url: string; fileName: string }[]>([])
    const [selectedImage, setSelectedImage] = useState<{ url: string; fileName: string } | null>(null)
    const [folders, setFolders] = useState<string[]>([])
    const [selectedFolder, setSelectedFolder] = useState<string | null>(null)
    const [newFolderName, setNewFolderName] = useState('')

    const loadGallery = async () => {
        try {
            const res = await fetch('/api/gallery-images')
            const data = await res.json()
            const images = data.images.map((url: string) => ({
                url,
                fileName: url.split('/').pop() || 'image',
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
        const res = await fetch(`/api/delete-gallery-image?file=${selectedImage.fileName}`, {
            method: 'DELETE',
        })
        if (res.ok) {
            setUploadedImages(prev => prev.filter(img => img.fileName !== selectedImage.fileName))
            setSelectedImage(null)
        }
    }

    const copyToClipboard = () => {
        if (selectedImage) navigator.clipboard.writeText(location.origin + selectedImage.url)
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
    return (
        <AdminLayout>

            <div className="flex flex-col gap-5 items-start">
            <div className="w-full h-full">
            <UppyDashboard onUploaded={handleUploaded} folder={selectedFolder} />
                </div>

                <div
                    className="flex-1 min-w-[300px] border border-gray-300 rounded p-3 max-h-[400px] overflow-y-auto"
                >
                    <h3 className="text-lg font-semibold mb-3">گالری تصاویر</h3>
                    {(selectedFolder
                        ? uploadedImages.filter(img =>
                            selectedFolder ? img.url.includes(`/${selectedFolder}/`) : true
                        )
                        : uploadedImages
                    ).length === 0 && <p>No images uploaded yet</p>}
                    {/*add and Folder icons row */}
                    <div className="flex gap-3 mb-4 overflow-x-auto w-full">
                        <div>
                        <div className="mb-4 flex gap-2 w-full">
                            <input
                                type="text"
                                value={newFolderName}
                                onChange={e => setNewFolderName(e.target.value)}
                                placeholder="عنوان پوشه جدید"
                                className="border rounded px-2 py-1 flex-grow text-sm"
                            />
                            <button
                                onClick={createFolder}
                                className="bg-blue-800 text-white px-4 py-1 rounded text-sm"
                            >
                                + افزودن پوشه
                            </button>
                        </div>
                        <div className='flex gap-4'>
                        <button
                            onClick={() => setSelectedFolder(null)}
                            className={`flex items-center gap-1 px-3 py-1 border rounded cursor-pointer ${selectedFolder === null ? 'bg-blue-200' : ''
                                }`}
                            title="all uploads"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-5 w-5 text-yellow-500"
                                fill="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path d="M10 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V8a2 2 0 00-2-2h-8l-2-2z" />
                            </svg>
                            <span className="truncate max-w-[80px]">all</span>
                        </button>
                        {folders.map(folder => (
                            <button
                                key={folder}
                                onClick={() => setSelectedFolder(folder)}
                                className={`flex items-center gap-1 px-3 py-1 border rounded cursor-pointer ${selectedFolder === folder ? 'bg-blue-200' : ''
                                    }`}
                                title={folder}
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    className="h-5 w-5 text-yellow-500"
                                    fill="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path d="M10 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V8a2 2 0 00-2-2h-8l-2-2z" />
                                </svg>
                                <span className="truncate max-w-[80px]">{folder}</span>
                            </button>
                        ))}
</div>
                    </div>
                    </div>
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-2">
                        {(selectedFolder
                            ? uploadedImages.filter(img => img.url.includes(`/uploads/${selectedFolder}/`))
                            : uploadedImages
                        ).map(({ url, fileName }, idx) => (
                            <div
                                key={idx}
                                className="border border-gray-200 bg-gray-100 rounded p-1 cursor-pointer"
                                onClick={() => setSelectedImage({ url, fileName })}
                            >
                                <img
                                    src={url}
                                    alt={fileName}
                                    className="w-full h-auto rounded"
                                    loading="lazy"
                                />
                                <p className="text-xs mt-1 break-words">{fileName}</p>
                            </div>
                        ))}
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
