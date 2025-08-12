import { useEffect, useState, useRef } from "react";
import MessageItem from "./MessageItem";
import { Socket } from "socket.io-client";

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
type ChatRoom = {
  id: string;
  name: string | null;
  participants: { id: string; name: string }[];
  messages: { content: string; createdAt: string }[];
};
type Props = {
  onSelectChat: (id: string) => void;
  token: string;
  chatRoomId: string | null;
  currentUserId: string;
  socket: Socket | null;
};

export default function ChatWindow({
  token,
  onSelectChat,
  chatRoomId,
  currentUserId,
  socket,
}: Props) {
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    messageId: string;
  } | null>(null);

  useEffect(() => {
    if (!chatRoomId) {
      setMessages([]);
      setSelectedIds(new Set());
      setSelectionMode(false);
      return;
    }

    setLoading(true);
    fetch(`http://localhost:3004/messages/${chatRoomId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setMessages(Array.isArray(data.messages) ? data.messages : []);
        setLoading(false);
        setSelectedIds(new Set());
        setSelectionMode(false);
      })
      .catch((err) => {
        console.error("Failed to load messages", err);
        setLoading(false);
      });
  }, [chatRoomId, token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!socket || !chatRoomId) return;

    const handleNewMessage = (message: Message) => {
      if (!message || !message.id || !message.sender) return;
      if (message.chatRoomId && message.chatRoomId !== chatRoomId) return;

      setMessages((msgs) => {
        const exists = msgs.find((m) => m.id === message.id);
        return exists ? msgs : [...msgs, message];
      });
    };

    socket.on("new-message", handleNewMessage);
    socket.emit("join-room", chatRoomId);

    return () => {
      socket.off("new-message", handleNewMessage);
    };
  }, [socket, chatRoomId]);

  const sendMessage = async () => {
    if (!input.trim() || !chatRoomId) return;

    const messageToSend = input.trim();
    setInput("");

    const tempId = "temp-" + Math.random().toString(36).slice(2);
    const tempMessage: Message = {
      id: tempId,
      content: messageToSend,
      createdAt: new Date().toISOString(),
      sender: { id: currentUserId, name: "شما" },
      chatRoomId,
      tempId,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            content: replyingTo.content,
            sender: replyingTo.sender,
          }
        : undefined,
    };

    setMessages((prev) => [...prev, tempMessage]);
    setReplyingTo(null); // Clear reply after sending

    try {
      const res = await fetch("http://localhost:3004/sendmessage", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          chatRoomId,
          content: messageToSend,
          senderId: currentUserId,
          replyToId: replyingTo?.id, // Send replyToId to backend
        }),
      });

      const text = await res.text();
      try {
        const createdMessage: Message = JSON.parse(text);
        setMessages((prev) =>
          prev.map((msg) => (msg.tempId === tempId ? createdMessage : msg))
        );
      } catch (err) {
        console.error("Invalid JSON from server:", text);
      }
    } catch (err) {
      console.error("Failed to send message:", err);
    }
  };

  const deleteMessage = async (messageId: string) => {
    if (!messageId) return;
    try {
      const res = await fetch(`http://localhost:3004/messages/${messageId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        console.error("Failed to delete message");
        return;
      }

      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      setSelectedIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(messageId);
        return newSet;
      });
    } catch (err) {
      console.error("Error deleting message:", err);
    }
  };

  const toggleSelectMessage = (id: string) => {
    setSelectedIds((prev) => {
      const newSet = new Set(prev);
      newSet.has(id) ? newSet.delete(id) : newSet.add(id);
      return newSet;
    });
  };

  const bulkDeleteMessages = async () => {
    if (selectedIds.size === 0) return;

    try {
      await Promise.all(
        Array.from(selectedIds).map((id) =>
          fetch(`http://localhost:3004/messages/${id}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          })
        )
      );

      setMessages((prev) => prev.filter((m) => !selectedIds.has(m.id)));
      setSelectedIds(new Set());
      setSelectionMode(false);
      setConfirmBulkDelete(false);
    } catch (err) {
      console.error("Error bulk deleting messages:", err);
    }
  };

  const getDisplayName = (room: ChatRoom) => {
    if (room.name && room.name.trim() !== "") return room.name;
    const other = room.participants.find((p) => p.id !== currentUserId);
    return other?.name || "چت بدون نام";
  };

  useEffect(() => {
    const handleClickOutside = () => {
      if (contextMenu) setContextMenu(null);
    };
    window.addEventListener("click", handleClickOutside);
    return () => window.removeEventListener("click", handleClickOutside);
  }, [contextMenu]);
  const currentRoom = chatRooms.find((room) => room.id === chatRoomId);

  return (
    <div className="flex flex-col border-l max-h-full p-4 w-full ">
      {!chatRoomId ? (
        <div className="text-center mt-20 text-gray-500">
          چتی انتخاب نشده است
        </div>
      ) : (
        <>
          <div className="mb-4 flex items-center justify-between">
            <div className="font-semibold">
              {currentRoom ? getDisplayName(currentRoom) : "چت"}
            </div>{" "}
            <div className="flex">
              <button
                onClick={() => {
                  if (selectionMode) setSelectedIds(new Set());
                  setSelectionMode(!selectionMode);
                }}
                className="bg-blue-600 text-white px-2 py-1 text-sm rounded hover:bg-blue-700"
              >
                {selectionMode ? "لغو انتخاب" : "انتخاب پیام‌ها"}
              </button>
              <div>
                <svg
                  className="w-5 h-5"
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
                    <circle
                      cx="5"
                      cy="12"
                      r="2"
                      stroke="#566ac4"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx="12"
                      cy="12"
                      r="2"
                      stroke="#566ac4"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx="19"
                      cy="12"
                      r="2"
                      stroke="#566ac4"
                      strokeWidth="1.5"
                    />
                  </g>
                </svg>
              </div>
            </div>
          </div>

          {selectionMode && selectedIds.size > 0 && (
            <div className="mb-4 flex items-center justify-between bg-red-100 border border-red-300 rounded p-3">
              <p>{selectedIds.size} پیام انتخاب شده</p>
              <button
                onClick={() => setConfirmBulkDelete(true)}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
              >
                حذف پیام‌های انتخاب شده
              </button>
            </div>
          )}

          <div
            className="flex-1 overflow-y-auto mb-4 max-h-[60vh] px-2 sm:px-0"
            role="log"
            aria-live="polite"
          >
            {loading && (
              <p className="text-center text-gray-500">
                در حال بارگذاری پیام‌ها...
              </p>
            )}
            {messages.length === 0 && !loading && (
              <p className="text-center text-gray-400 mt-10">
                هیچ پیامی وجود ندارد.
              </p>
            )}
            {messages.map((msg) => (
              <MessageItem
                key={msg.id}
                message={msg}
                currentUserId={currentUserId}
                onDelete={deleteMessage}
                selectionMode={selectionMode}
                isSelected={selectedIds.has(msg.id)}
                onToggleSelect={() => toggleSelectMessage(msg.id)}
                onRightClick={(x, y, id) =>
                  setContextMenu({ x, y, messageId: id })
                }
                onReply={(message) => setReplyingTo(message)}
              />
            ))}
            <div ref={messagesEndRef} />
          </div>
          {replyingTo && (
            <div className="mb-2 p-4 border-l-4 border-blue-500 bg-blue-50 rounded text-sm relative">
              <button
                onClick={() => setReplyingTo(null)}
                className="absolute top-1 right-2 text-gray-500 hover:text-gray-700"
                aria-label="Cancel reply"
              >
                ✕
              </button>
              <p className="truncate text-gray-700">
                پاسخ به: <strong>{replyingTo.sender.name}:</strong>{" "}
                {replyingTo.content}
              </p>
            </div>
          )}

          {!selectionMode && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="flex-1 border rounded p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="پیام خود را بنویسید..."
                aria-label="متن پیام"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="bg-blue-600 text-white px-6 rounded disabled:opacity-50 hover:bg-blue-700 disabled:cursor-not-allowed"
              >
                ارسال
              </button>
            </form>
          )}

          {confirmBulkDelete && (
            <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
              <div className="bg-white p-6 rounded shadow-lg max-w-sm w-full text-right">
                <h3 className="text-lg mb-4">حذف پیام‌ها</h3>
                <p className="mb-4">
                  آیا مطمئن هستید که می‌خواهید {selectedIds.size} پیام انتخاب
                  شده را حذف کنید؟
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setConfirmBulkDelete(false)}
                    className="px-4 py-2 border rounded hover:bg-gray-100"
                  >
                    انصراف
                  </button>
                  <button
                    onClick={bulkDeleteMessages}
                    className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
                  >
                    حذف
                  </button>
                </div>
              </div>
            </div>
          )}

          {contextMenu && (
            <div
              className="fixed z-50 bg-white border rounded shadow-md w-48 text-sm"
              style={{ top: contextMenu.y, left: contextMenu.x }}
            >
              <button
                onClick={() => {
                  setContextMenu(null);
                  setSelectionMode(true);
                  toggleSelectMessage(contextMenu.messageId);
                }}
                className="w-full text-right px-1 py-1 text-sm hover:bg-gray-100"
              >
                انتخاب پیام‌ها
              </button>
              <button
                onClick={() => {
                  setContextMenu(null);
                  deleteMessage(contextMenu.messageId);
                }}
                className="w-full text-right px-4 py-2 text-red-600 hover:bg-red-100"
              >
                حذف پیام
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
