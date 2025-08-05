import { useEffect, useState, useRef } from "react";
import UserAvatar from "./UserAvatar";
import { Socket } from "socket.io-client";
type ChatRoom = {
  id: string;
  name: string | null;
  participants: { id: string; name: string }[];
  messages: { content: string; createdAt: string }[];
};

type Props = {
  token: string;
  currentUserId: string;
  selectedChatId: string | null;
  onSelectChat: (id: string) => void;
  socket: Socket | null;
};

export default function ChatList({
  token,
  currentUserId,
  selectedChatId,
  onSelectChat,
  socket,
}: Props) {
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const [loading, setLoading] = useState(false);
  const [unreadMap, setUnreadMap] = useState<Record<string, boolean>>({});

  // Context menu state
  const [contextMenuChatId, setContextMenuChatId] = useState<string | null>(
    null
  );
  const [contextMenuAnchor, setContextMenuAnchor] =
    useState<HTMLElement | null>(null);

  const contextMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchChatRooms = async () => {
      setLoading(true);
      try {
        const res = await fetch("http://localhost:3004/getchatroom", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setChatRooms(data.chatRooms);
      } catch (error) {
        console.error("Failed to fetch chat rooms", error);
      } finally {
        setLoading(false);
      }
    };
    fetchChatRooms();
  }, [token]);

  const getDisplayName = (room: ChatRoom) => {
    if (room.name && room.name.trim() !== "") return room.name;
    const other = room.participants.find((p) => p.id !== currentUserId);
    return other?.name || "چت بدون نام";
  };

useEffect(() => {
  if (!socket) return;

  const handleIncomingMessage = (message: {
    chatRoomId: string;
    sender: { id: string };
  }) => {
    if (!message.chatRoomId || message.sender.id === currentUserId) return;
    if (message.chatRoomId !== selectedChatId) {
      setUnreadMap((prev) => ({ ...prev, [message.chatRoomId]: true }));
    }
  };

  socket.on("new-message", handleIncomingMessage);

  return () => {
    socket.off("new-message", handleIncomingMessage); // ✅ returns void
  };
}, [socket, selectedChatId, currentUserId]);


  // Right-click handler - store clicked element for positioning context menu
  const onContextMenu = (
    e: React.MouseEvent<HTMLButtonElement>,
    chatId: string
  ) => {
    e.preventDefault();
    setContextMenuChatId(chatId);
    setContextMenuAnchor(e.currentTarget);
  };

  // Close context menu on clicking outside both menu and anchor element
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        contextMenuRef.current &&
        !contextMenuRef.current.contains(event.target as Node) &&
        contextMenuAnchor &&
        !contextMenuAnchor.contains(event.target as Node)
      ) {
        setContextMenuChatId(null);
        setContextMenuAnchor(null);
      }
    };

    if (contextMenuChatId) {
      document.addEventListener("mousedown", handleClickOutside);
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [contextMenuChatId, contextMenuAnchor]);

  // Rename chatroom state
  const [renamingChatId, setRenamingChatId] = useState<string | null>(null);
  const [renameInput, setRenameInput] = useState("");

  const startRename = (chatId: string) => {
    const room = chatRooms.find((r) => r.id === chatId);
    setRenameInput(room?.name || "");
    setRenamingChatId(chatId);
    setContextMenuChatId(null);
    setContextMenuAnchor(null);
  };

  const submitRename = async () => {
    if (!renamingChatId || !renameInput.trim()) return;

    try {
      const res = await fetch(
        `http://localhost:3004/getchatroom/${renamingChatId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ name: renameInput.trim() }),
        }
      );

      if (!res.ok) {
        const text = await res.text();
        console.error("Failed to rename chat room:", res.status, text);
        return;
      }

      setChatRooms((prev) =>
        prev.map((r) =>
          r.id === renamingChatId ? { ...r, name: renameInput.trim() } : r
        )
      );
      setRenamingChatId(null);
    } catch (err) {
      console.error("Error renaming chat room:", err);
    }
  };

  // Delete chatroom state
  const [deletingChatId, setDeletingChatId] = useState<string | null>(null);

  const confirmDelete = (chatId: string) => {
    setDeletingChatId(chatId);
    setContextMenuChatId(null);
    setContextMenuAnchor(null);
  };

  const submitDelete = async () => {
    if (!deletingChatId) return;

    try {
      const res = await fetch(
        `http://localhost:3004/getchatroom/${deletingChatId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!res.ok) {
        const text = await res.text();
        console.error("Failed to delete chat room:", res.status, text);
        return;
      }

      setChatRooms((prev) => prev.filter((r) => r.id !== deletingChatId));
      setDeletingChatId(null);

      if (selectedChatId === deletingChatId) onSelectChat("null");
    } catch (err) {
      console.error("Error deleting chat room:", err);
    }
  };
  const handleSelectChat = (id: string) => {
    setUnreadMap((prev) => {
      const newMap = { ...prev };
      delete newMap[id];
      return newMap;
    });
    onSelectChat(id);
  };

  // Context menu style calculated from anchor element's position
  const contextMenuStyle = contextMenuAnchor
    ? (() => {
        const rect = contextMenuAnchor.getBoundingClientRect();
        return {
          position: "fixed" as const,
          top: rect.bottom + window.scrollY,
          left: rect.left + window.scrollX,
          zIndex: 50,
          width: 160,
        };
      })()
    : { display: "none" };

  return (
    <div className="w-full sm:w-1/3 border-r overflow-y-auto max-h-full relative flex flex-col  bg-white">
      <h2 className="font-bold p-4 border-b text-lg sticky top-0 bg-white z-10">
        چت‌ها
      </h2>

      {loading && (
        <p className="p-4 text-center text-gray-500">در حال بارگذاری...</p>
      )}

      <div className="flex-col-2 overflow-y-auto">
        {chatRooms.length === 0 && !loading && (
          <p className="text-center text-gray-400 mt-10">هیچ چتی وجود ندارد.</p>
        )}
        {chatRooms.map((room) => {
          const lastMessage = room.messages[0];
          const isSelected = selectedChatId === room.id;
          return (
            <button
              key={room.id}
              onClick={() => handleSelectChat(room.id)}
              onContextMenu={(e) => onContextMenu(e, room.id)}
              className={`w-full justify-between text-left p-4 flex items-center gap-3 border-b hover:bg-gray-100 focus:outline-none focus:bg-gray-200 transition
                ${isSelected ? "bg-gray-200" : "bg-white"}
              `}
            >
              <div className="flex">
                <UserAvatar name={getDisplayName(room)} />
                <div className="mr-2 min-w-0 text-right">
                  {unreadMap[room.id] && (
                    <span className="ml-2 w-2 h-2 bg-red-500 rounded-full" />
                  )}
                  <div className="font-semibold">{getDisplayName(room)}</div>
                  <div className="text-xs text-gray-600">
                    {lastMessage ? lastMessage.content : "بدون پیام"}
                  </div>
                </div>
              </div>
              {lastMessage && (
                <time
                  className="text-xs text-gray-400 whitespace-nowrap ml-2"
                  dateTime={lastMessage.createdAt}
                >
                  {new Date(lastMessage.createdAt).toLocaleTimeString("fa-IR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              )}
            </button>
          );
        })}
      </div>

      {/* Context menu */}
      {contextMenuChatId && (
        <div
          ref={contextMenuRef}
          style={contextMenuStyle}
          className="bg-white border rounded shadow-md z-50 w-40 text-right"
        >
          <button
            className="block w-full text-right px-4 py-2 hover:bg-gray-100 border-b"
            onClick={() => startRename(contextMenuChatId)}
          >
            تغییر نام چت
          </button>
          <button
            className="block w-full text-right px-4 py-2 hover:bg-red-100 text-red-600 border-b"
            onClick={() => confirmDelete(contextMenuChatId)}
          >
            حذف چت
          </button>
          <button
            className="block w-full text-right px-4 py-2 hover:bg-gray-100"
            onClick={() => {
              setContextMenuChatId(null);
              setContextMenuAnchor(null);
            }}
          >
            انصراف
          </button>
        </div>
      )}

      {/* Rename Modal */}
      {renamingChatId && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
          <div className="bg-white p-6 rounded shadow-lg max-w-sm w-full">
            <h3 className="text-lg mb-4">تغییر نام چت</h3>
            <input
              type="text"
              value={renameInput}
              onChange={(e) => setRenameInput(e.target.value)}
              className="w-full border rounded p-2 mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="نام جدید چت"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setRenamingChatId(null)}
                className="px-4 py-2 border rounded hover:bg-gray-100"
              >
                انصراف
              </button>
              <button
                onClick={submitRename}
                disabled={!renameInput.trim()}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
              >
                ذخیره
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingChatId && (
        <div className="fixed inset-0 bg-blue-200/60 flex justify-center items-center z-50">
          <div className="bg-white p-6 rounded shadow-lg max-w-sm w-full text-right">
            <h3 className="text-lg mb-4">حذف چت</h3>
            <p className="mb-4">
              آیا مطمئن هستید که می‌خواهید این چت را حذف کنید؟
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDeletingChatId(null)}
                className="px-4 py-2 border rounded hover:bg-gray-100"
              >
                انصراف
              </button>
              <button
                onClick={submitDelete}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
              >
                حذف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
