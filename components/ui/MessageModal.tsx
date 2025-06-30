import React from 'react';

interface MessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  message?: string;
  title?: string;
  size?: string;
  children?: React.ReactNode;
}

const MessageModal: React.FC<MessageModalProps> = ({
  isOpen,
  onClose,
  message,
  title,
  size = 'md',
  children,
}) => {
  if (!isOpen) return null;

  // Modal width classes based on size prop
  const widthClass =
    size === 'sm' ? 'w-1/6' :
    size === 'lg' ? 'w-1/2' :
    'w-1/4'; // default md

  return (
    <div className="fixed inset-0 backdrop-blur-lg w-full flex justify-center items-center z-50">
      <div className={`bg-blue-100 p-6 rounded-lg ${widthClass} py-10`}>
        {title && <h2 className="mb-4 text-center font-bold text-lg">{title}</h2>}
        {message && <p className="mb-4 text-center">{message}</p>}
        {children}
        <div className="flex justify-center">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};

export default MessageModal;
