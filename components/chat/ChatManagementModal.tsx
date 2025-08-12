import { useState } from "react";

type Participant = {
  id: string;
  name: string;
  imageUrl?: string;
};

type ChatRoom = {
  id: string;
  name: string | null;
  participants: Participant[];
};

type Props = {
  chatRoom: ChatRoom;
  currentUserId: string;
  token: string;
  onClose: () => void;
  onChatUpdate: (updatedRoom: ChatRoom) => void;
  onChatDelete: (deletedId: string) => void;
};

export default function ChatManagementModal({
  chatRoom,
  currentUserId,
  token,
  onClose,
  onChatUpdate,
  onChatDelete,
}: Props) {
  const [mode, setMode] = useState<"menu" | "rename" | "participants">("menu");
  const [newChatName, setNewChatName] = useState(chatRoom.name || "");
  const [newParticipantId, setNewParticipantId] = useState("");
  const [participantsToRemove, setParticipantsToRemove] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const renameChat = async () => {
    if (!newChatName.trim()) {
      setError("نام چت نمی‌تواند خالی باشد");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`http://localhost:3004/getchatroom/${chatRoom.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: newChatName.trim() }),
      });

      if (!res.ok) {
        throw new Error("Failed to rename chat");
      }

      const updatedRoom = { ...chatRoom, name: newChatName.trim() };
      onChatUpdate(updatedRoom);
      setMode("menu");
      setError("");
    } catch (err) {
      console.error("Error renaming chat:", err);
      setError("خطا در تغییر نام چت");
    } finally {
      setLoading(false);
    }
  };

  const addParticipant = async () => {
    if (!newParticipantId.trim()) {
      setError("شناسه کاربر نمی‌تواند خالی باشد");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `http://localhost:3004/getchatroom/${chatRoom.id}/participants`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ participantId: newParticipantId.trim() }),
        }
      );

      if (!res.ok) {
        throw new Error("Failed to add participant");
      }

      const data = await res.json();
      onChatUpdate(data.chatRoom);
      setNewParticipantId("");
      setError("");
    } catch (err) {
      console.error("Error adding participant:", err);
      setError("خطا در افزودن عضو جدید");
    } finally {
      setLoading(false);
    }
  };

  const removeParticipants = async () => {
    if (participantsToRemove.size === 0) return;

    setLoading(true);
    try {
      const res = await fetch(
        `http://localhost:3004/getchatroom/${chatRoom.id}/participants`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            participantIds: Array.from(participantsToRemove),
          }),
        }
      );

      if (!res.ok) {
        throw new Error("Failed to remove participants");
      }

      const data = await res.json();
      onChatUpdate(data.chatRoom);
      setParticipantsToRemove(new Set());
      setError("");
    } catch (err) {
      console.error("Error removing participants:", err);
      setError("خطا در حذف اعضا");
    } finally {
      setLoading(false);
    }
  };

  const deleteChat = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:3004/getchatroom/${chatRoom.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error("Failed to delete chat");
      }

      onChatDelete(chatRoom.id);
    } catch (err) {
      console.error("Error deleting chat:", err);
      setError("خطا در حذف چت");
    } finally {
      setLoading(false);
    }
  };

  const toggleParticipantSelection = (id: string) => {
    setParticipantsToRemove(prev => {
      const newSet = new Set(prev);
      newSet.has(id) ? newSet.delete(id) : newSet.add(id);
      return newSet;
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg shadow max-w-sm w-full">
        <h3 className="text-lg font-semibold mb-4 text-right">مدیریت چت</h3>

        {error && (
          <div className="mb-4 p-2 bg-red-100 text-red-700 rounded text-right">
            {error}
          </div>
        )}

        {mode === "menu" && (
          <div className="flex flex-col gap-2 text-right">
            <button
              onClick={() => {
                setMode("rename");
                setNewChatName(chatRoom.name || "");
              }}
              className="w-full px-4 py-2 border-b hover:bg-gray-100 text-right"
            >
              تغییر نام چت
            </button>
            <button
              onClick={() => {
                setMode("participants");
                setParticipantsToRemove(new Set());
              }}
              className="w-full px-4 py-2 border-b hover:bg-gray-100 text-right"
            >
              مدیریت اعضا
            </button>
            <button
              onClick={() => setConfirmDelete(true)}
              className="w-full px-4 py-2 text-red-600 hover:bg-red-100 text-right"
            >
              حذف چت
            </button>
            <button
              onClick={onClose}
              className="w-full px-4 py-2 mt-4 border-t hover:bg-gray-100 text-right"
            >
              بستن
            </button>
          </div>
        )}

        {mode === "rename" && (
          <div className="mb-4">
            <input
              type="text"
              value={newChatName}
              onChange={(e) => setNewChatName(e.target.value)}
              className="w-full border rounded px-4 py-2 mb-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="نام جدید چت"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setMode("menu")}
                disabled={loading}
                className="px-4 py-2 border rounded hover:bg-gray-100"
              >
                انصراف
              </button>
              <button
                onClick={renameChat}
                disabled={loading || !newChatName.trim()}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? "در حال ذخیره..." : "ذخیره"}
              </button>
            </div>
          </div>
        )}

        {mode === "participants" && (
          <div className="mb-4">
            <div className="mb-4">
              <h4 className="font-medium mb-2 text-right">افزودن عضو جدید</h4>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newParticipantId}
                  onChange={(e) => setNewParticipantId(e.target.value)}
                  className="flex-1 border rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="شناسه کاربر جدید"
                  disabled={loading}
                />
                <button
                  onClick={addParticipant}
                  disabled={loading || !newParticipantId.trim()}
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? "..." : "افزودن"}
                </button>
              </div>
            </div>

            <div className="mb-4">
              <h4 className="font-medium mb-2 text-right">حذف اعضا</h4>
              {chatRoom.participants.filter(p => p.id !== currentUserId).length === 0 ? (
                <p className="text-gray-500 text-right">هیچ عضو دیگری وجود ندارد</p>
              ) : (
                <>
                  <div className="max-h-40 overflow-y-auto border rounded p-2">
                    {chatRoom.participants
                      .filter(p => p.id !== currentUserId)
                      .map(participant => (
                        <div 
                          key={participant.id} 
                          className="flex items-center justify-between p-2 hover:bg-gray-100 rounded"
                        >
                          <span>{participant.name}</span>
                          <input
                            type="checkbox"
                            checked={participantsToRemove.has(participant.id)}
                            onChange={() => toggleParticipantSelection(participant.id)}
                            className="ml-2"
                            disabled={loading}
                          />
                        </div>
                      ))}
                  </div>
                  {participantsToRemove.size > 0 && (
                    <div className="flex justify-end mt-2">
                      <button
                        onClick={removeParticipants}
                        disabled={loading}
                        className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50"
                      >
                        {loading ? "..." : `حذف انتخاب‌ها (${participantsToRemove.size})`}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                onClick={() => setMode("menu")}
                disabled={loading}
                className="px-4 py-2 border rounded hover:bg-gray-100"
              >
                بازگشت
              </button>
            </div>
          </div>
        )}

        {confirmDelete && (
          <div className="mb-4 text-right">
            <p className="mb-4">آیا مطمئن هستید که می‌خواهید این چت را حذف کنید؟</p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDelete(false)}
                disabled={loading}
                className="px-4 py-2 border rounded hover:bg-gray-100"
              >
                انصراف
              </button>
              <button
                onClick={deleteChat}
                disabled={loading}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? "در حال حذف..." : "حذف چت"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}