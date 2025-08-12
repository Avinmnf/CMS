import React, { useState } from "react";
import UserAvatar from "./UserAvatar";

type Message = {
  id: string;
  content: string;
  createdAt: string;
  sender: {
    id: string;
    name: string;
  };
  chatRoomId?: string;
  tempId?: string;
  replyTo?: {
    id: string;
    content: string;
    sender: {
      id: string;
      name: string;
    };
  };
};

type Props = {
  message: Message;
  currentUserId: string;
  onDelete: (messageId: string) => void;
  onRightClick?: (x: number, y: number, id: string) => void;
  // New props for bulk selection mode
  selectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: () => void;
  onReply?: (message: Message) => void;
};

export default function MessageItem({
  message,
  currentUserId,
  onDelete,
  selectionMode = false,
  isSelected = false,
  onToggleSelect,
  onReply,
}: Props) {
  const isMe = message.sender?.id === currentUserId;
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const timeStr = message.createdAt ?? "";
  const parsed = Date.parse(timeStr);
  const formattedTime =
    !timeStr || isNaN(parsed)
      ? null
      : new Date(parsed).toLocaleTimeString("fa-IR", {
          hour: "2-digit",
          minute: "2-digit",
        });

  const handleRightClick = (e: React.MouseEvent) => {
    if (!isMe || selectionMode) return;
    e.preventDefault();
    setShowDeleteModal(true);
  };

  return (
    <>
      <div
        className={`flex ${
          isMe ? "justify-start" : "justify-end"
        } mb-2 px-2 items-center`}
        onContextMenu={handleRightClick}
        title={isMe && !selectionMode ? "برای حذف، راست‌کلیک کنید" : ""}
      >
        {/* Show checkbox if selection mode is on and message belongs to current user */}
        {selectionMode && isMe && (
          <>
            <input
              type="checkbox"
              checked={isSelected}
              onChange={onToggleSelect}
              className="mr-2 w-4 h-4 cursor-pointer"
              aria-label="انتخاب پیام"
            />
          </>
        )}

        <div
          className={`
            max-w-[100%] sm:max-w-[60%] min-w-[20%] px-2 py-1 rounded-2xl relative backdrop-blur-md border shadow-md
            ${
              isMe
                ? "bg-green-200/60 border-green-300 text-gray-900 ml-2 rounded-br-none"
                : "bg-white/70 border-gray-300 text-gray-800 mr-2 rounded-bl-none"
            }
          `}
        >
          {message.sender?.name && !isMe && (
            <p className="text-xs text-blue-700 font-semibold mb-1 truncate">
              {message.sender.name}
            </p>
          )}
          {message.replyTo && (
            <div
              className="mb-1 p-2 rounded bg-gray-100 border-l-4 border-blue-400 cursor-pointer text-xs text-gray-600"
              onClick={() => {
                // Optional: scroll to replied message or highlight it
              }}
              title={`پاسخ به: ${message.replyTo.sender.name}`}
            >
              <strong>{message.replyTo.sender.name}:</strong>{" "}
              {message.replyTo.content.length > 100
                ? message.replyTo.content.slice(0, 100) + "..."
                : message.replyTo.content}
            </div>
          )}

          <p className="whitespace-pre-wrap break-words leading-relaxed text-sm text-right">
            {message.content}
          </p>
          <div className="flex justify-between">
            {!isMe && onReply && (
              <button
                onClick={() => onReply(message)}
                className="text-blue-500 text-xs hover:text-blue-700 mt-1"
                aria-label="Reply to message"
              >
                <svg
                  className="w-3 h-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <g id="SVGRepo_bgCarrier" strokeWidth="0" />
                  <g
                    id="SVGRepo_tracerCarrier"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <g id="SVGRepo_iconCarrier">
                    <path
                      d="M16 5L21 10L16 15"
                      stroke="#566ac4"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M21 10H13C7.47715 10 3 14.4772 3 20V21"
                      stroke="#566ac4"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                </svg>
              </button>
            )}
            <small className="block text-[11px] mt-1 text-gray-500 text-left">
              {formattedTime ?? "در حال ارسال..."}
            </small>
          </div>
        </div>
        <div className="mr-2">
          {!isMe && message.sender?.name && (
            <UserAvatar name={message.sender.name} />
          )}
        </div>
      </div>

      {/* Single message delete confirmation modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
          <div className="bg-white p-6 rounded shadow-lg max-w-sm w-full text-right">
            <h3 className="text-lg mb-4">حذف پیام</h3>
            <p className="mb-4 text-sm">
              آیا مطمئن هستید که می‌خواهید این پیام را حذف کنید؟
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 border rounded hover:bg-gray-100"
              >
                انصراف
              </button>
              <button
                onClick={() => {
                  onDelete(message.id);
                  setShowDeleteModal(false);
                }}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
              >
                حذف
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
