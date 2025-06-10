'use client'
import React from 'react'

type GalleryModalProps = {
  image: { url: string; fileName: string }
  onClose: () => void
  onDelete: () => void
  onCopy: () => void
}

export default function GalleryModal({ image, onClose, onDelete, onCopy }: GalleryModalProps) {
  return (
    <div className="fixed inset-0 z-[9999] bg-black bg-opacity-5 flex justify-center items-center">
      <div className="bg-white p-10 rounded-lg max-w-md w-full relative shadow-xl">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-500 hover:text-red-500 text-xl font-bold"
        >
          ✖
        </button>

        <img
          src={image.url}
          alt={image.fileName}
          className="w-full rounded-md mb-4"
        />

        <p className="text-sm mb-1 text-end">
          <strong>Filename:</strong> {image.fileName}
        </p>

        <p className="text-sm font-medium mb-1 text-end">URL:</p>

        <div className="flex items-center gap-2 mb-4">
          <input
            type="text"
            readOnly
            value={location.origin + image.url}
            className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded-md"
          />
          <button
            onClick={onCopy}
            className="bg-blue-500 text-white px-3 py-1 rounded-md hover:bg-blue-600 text-sm"
          >
            Copy
          </button>
        </div>

        <button
          onClick={onDelete}
          className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm w-full"
        >
          Delete
        </button>
      </div>
    </div>
  )
}
