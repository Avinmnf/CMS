'use client'
import Image from 'next/image';
import React, { useEffect, useRef } from 'react'

type GalleryModalProps = {
  image: { url: string; fileName: string }
  onClose: () => void
  onDelete: () => void
  onCopy: () => void
}

export default function GalleryModal({ image, onClose, onDelete, onCopy }: GalleryModalProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // Focus the input for easier copying
    inputRef.current?.focus()
    // Prevent background scroll when modal is open
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      tabIndex={-1}
      onClick={onClose}
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 bg-opacity-60 backdrop-blur-sm transition-all duration-300 animate-in fade-in-0"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col lg:flex-row animate-in zoom-in-95 duration-300"
      >
        {/* Header with close button */}
        <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/20 to-transparent p-4 lg:hidden">
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="ml-auto flex items-center justify-center w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full text-gray-700 hover:bg-white hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200 shadow-lg"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Image Preview Section */}
        <div className="flex-1 bg-gray-50 flex items-center justify-center p-6 lg:p-8 min-h-[300px] lg:min-h-[500px] relative">
          <div className="relative max-w-full max-h-full">
            {(() => {
              const ext = image.fileName.split('.').pop()?.toLowerCase();
              const isVideo = ext === 'mp4' || ext === 'avi' || ext === 'mov' || ext === 'webm';

              if (isVideo) {
                return (
                  <video
                    src={image.url}
                    className="max-w-full max-h-full object-contain rounded-lg shadow-lg"
                    controls
                    muted
                    loop
                  />
                );
              } else {
                return (
                  <Image
                    src={image.url}
                    alt={image.fileName}
                    className="max-w-full max-h-full object-contain rounded-lg shadow-lg"
                    loading="lazy"
                    width={320}
                    height={340}
                  />
                );
              }
            })()}

            {/* Overlay info */}
            <div className="absolute bottom-4 left-4 right-4 bg-black/70 backdrop-blur-sm rounded-lg p-3 text-white text-sm opacity-0 hover:opacity-100 transition-opacity duration-200">
              <p className="truncate">{image.fileName}</p>
            </div>
          </div>


          {/* Desktop close button */}
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="hidden lg:flex absolute top-4 right-4 items-center justify-center w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full text-gray-700 hover:bg-white hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200 shadow-lg"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Information Panel */}
        <div className="w-full lg:w-96 bg-white border-t lg:border-t-0 lg:border-l border-gray-200 flex flex-col">
          {/* Header */}
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <h2
                  id="modal-title"
                  className="text-lg font-semibold text-gray-900 break-words leading-tight"
                  title={image.fileName}
                >
                  {image.fileName}
                </h2>
                <p className="text-sm text-gray-500 mt-1">تصویر گالری</p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 p-6 space-y-6">
            {/* URL Section */}
            <div className="space-y-3">
              <label htmlFor="image-url" className="text-sm font-medium text-gray-700 flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                لینک تصویر
              </label>

              <div className="relative">
                <input
                  id="image-url"
                  type="text"
                  readOnly
                  ref={inputRef}
                  value={`${image.url}`}
                  className="w-full rounded-lg border border-gray-300 bg-gray-50 px-4 py-3 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 pr-12"
                  aria-describedby="copy-help"
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                  </svg>
                </div>
              </div>

              <button
                onClick={onCopy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-white text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 shadow-sm hover:shadow-md"
                aria-label="Copy image URL to clipboard"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                کپی لینک
              </button>
            </div>

            {/* Image Details */}
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-gray-700 flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                جزئیات تصویر
              </h3>
              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">نام فایل:</span>
                  <span className="text-gray-900 font-medium truncate max-w-[200px]" title={image.fileName}>
                    {image.fileName}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">مسیر:</span>
                  <span className="text-gray-900 font-medium truncate max-w-[200px]" title={image.url}>
                    {image.url}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="p-6 border-t border-gray-100 bg-gray-50">
            <button
              onClick={onDelete}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-red-700 text-sm font-medium hover:bg-red-100 hover:border-red-300 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-all duration-200"
              aria-label={`Delete image ${image.fileName}`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              حذف تصویر
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}