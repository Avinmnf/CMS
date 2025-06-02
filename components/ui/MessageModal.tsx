// components/ui/MessageModal.tsx
import React from 'react';

interface MessageModalProps {
    message: string;
    onClose: () => void;
}

const MessageModal: React.FC<MessageModalProps> = ({ message, onClose }) => {
    return (
        <div className="fixed inset-0 backdrop-blur-lg w-full flex justify-center items-center z-50">
            <div className="bg-blue-100 p-6 rounded-lg  w-1/4 py-10">
                <p className="mb-4 text-center">{message}</p>
                <div className='flex justify-center'>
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