import React from 'react';

type ConfirmModalProps = {
  isOpen: boolean;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmModal({ isOpen, message, onConfirm, onCancel }: ConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 backdrop-blur-lg w-full flex justify-center items-center z-50"
      onClick={onCancel}
    >
      <div
        className="bg-violet-100 rounded p-15 shadow border text-black"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="mb-10 text-center font-bold text-lg">{message}</p>
        <div className="flex justify-center gap-4">
          <button
            className="px-6 py-2 bg-gray-300 rounded"
            onClick={onCancel}
          >
            لغو
          </button>
          <button
            className="px-6 py-2 bg-red-600 text-white rounded"
            onClick={onConfirm}
          >
            حذف
          </button>
        </div>
      </div>
    </div>
  );
}
