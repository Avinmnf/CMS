import { useEffect, useState, useRef } from "react";
import UserAvatar from "./UserAvatar";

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
};

export default function ChatList({
  token,
  currentUserId,
  selectedChatId,
  onSelectChat,
}: Props) {
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const [loading, setLoading] = useState(false);

  // Context menu state
  const [contextMenuChatId, setContextMenuChatId] = useState<string | null>(null);
  const [contextMenuPos, setContextMenuPos] = useState<{ x: number; y: number } | null>(null);
  const [renamingChatId, setRenamingChatId] = useState<string | null>(null);
  const [renameInput, setRenameInput] = useState("");
  const [deletingChatId, setDeletingChatId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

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

  // Right-click handler
  const onContextMenu = (e: React.MouseEvent, chatId: string) => {
    e.preventDefault();
    setContextMenuChatId(chatId);
    setContextMenuPos({ x: e.clientX, y: e.clientY });
  };

  // Close context menu on click outside
  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setContextMenuChatId(null);
      }
    };
    document.addEventListener("click", onClickOutside);
    return () => document.removeEventListener("click", onClickOutside);
  }, []);

  // Rename chatroom
  const startRename = (chatId: string) => {
    const room = chatRooms.find((r) => r.id === chatId);
    setRenameInput(room?.name || "");
    setRenamingChatId(chatId);
    setContextMenuChatId(null);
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

      // Update local chatRooms state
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

  // Delete chatroom
  const confirmDelete = (chatId: string) => {
    setDeletingChatId(chatId);
    setContextMenuChatId(null);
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

      // Remove from local list
      setChatRooms((prev) => prev.filter((r) => r.id !== deletingChatId));
      setDeletingChatId(null);

      // If deleted chat was selected, clear selection
      if (selectedChatId === deletingChatId) onSelectChat("null");
    } catch (err) {
      console.error("Error deleting chat room:", err);
    }
  };

  return (
    <div
      className="w-full sm:w-1/3 border-r overflow-y-auto max-h-[600px] flex flex-col relative bg-white"
      ref={containerRef}
    >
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
              onClick={() => onSelectChat(room.id)}
              onContextMenu={(e) => onContextMenu(e, room.id)}
              className={`w-full justify-between text-left p-3 flex items-center gap-3 border-b hover:bg-gray-100 focus:outline-none focus:bg-gray-200 transition
                ${isSelected ? "bg-gray-200" : "bg-white"}
              `}
            >
              <div className="flex">
              <UserAvatar name={getDisplayName(room)} />
              <div className="mr-2 min-w-0">
                <div className="font-semibold ">{getDisplayName(room)}</div>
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
      {contextMenuChatId && contextMenuPos && (
        <div
          style={{
            top: contextMenuPos.y,
            left: contextMenuPos.x,
          }}
          className="fixed bg-white border rounded shadow-md z-50 w-40 text-right"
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
            onClick={() => setContextMenuChatId(null)}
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
            <p className="mb-4">آیا مطمئن هستید که می‌خواهید این چت را حذف کنید؟</p>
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
