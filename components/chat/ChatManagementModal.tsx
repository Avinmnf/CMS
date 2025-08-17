import { useState } from "react";

type ChatManagementModalProps = {
  currentRoom: {
    id: string;
    name: string | null;
    participants: {
      id: string;
      name: string;
      imageUrl?: string;
    }[];
  } | undefined;
  currentUserId: string;
  token: string;
  onClose: () => void;
  onChatRenamed: (newName: string) => void;
  onChatDeleted: () => void;
  onParticipantsUpdated: (updatedParticipants: {
    id: string;
    name: string;
    imageUrl?: string;
  }[]) => void;
};

export default function ChatManagementModal({
  currentRoom,
  currentUserId,
  token,
  onClose,
  onChatRenamed,
  onChatDeleted,
  onParticipantsUpdated,
}: ChatManagementModalProps) {
  const [renamingChat, setRenamingChat] = useState(false);
  const [newChatName, setNewChatName] = useState(currentRoom?.name || "");
  const [confirmDeleteChat, setConfirmDeleteChat] = useState(false);
  const [managingParticipants, setManagingParticipants] = useState(false);
  const [newParticipantId, setNewParticipantId] = useState("");
  const [participantsToRemove, setParticipantsToRemove] = useState<Set<string>>(
    new Set()
  );

  const renameChat = async () => {
    if (!currentRoom?.id || !newChatName.trim()) return;

    try {
      const res = await fetch(
        `http://localhost:3004/getchatroom/${currentRoom.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ name: newChatName.trim() }),
        }
      );

      if (!res.ok) {
        console.error("Failed to rename chat");
        return;
      }

      onChatRenamed(newChatName.trim());
      setRenamingChat(false);
      setNewChatName("");
      onClose();
    } catch (err) {
      console.error("Error renaming chat:", err);
    }
  };

  const deleteChat = async () => {
    if (!currentRoom?.id) return;

    try {
      const res = await fetch(
        `http://localhost:3004/getchatroom/${currentRoom.id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!res.ok) {
        console.error("Failed to delete chat");
        return;
      }

      onChatDeleted();
      setConfirmDeleteChat(false);
      onClose();
    } catch (err) {
      console.error("Error deleting chat:", err);
    }
  };

  const addParticipant = async () => {
    if (!currentRoom?.id || !newParticipantId.trim()) return;

    try {
      const res = await fetch(
        `http://localhost:3004/getchatroom/${currentRoom.id}`,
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
        console.error("Failed to add participant");
        return;
      }

      const newParticipant = { id: newParticipantId, name: "New User" };
      const updatedParticipants = [
        ...(currentRoom?.participants || []),
        newParticipant,
      ];
      onParticipantsUpdated(updatedParticipants);
      setNewParticipantId("");
      setManagingParticipants(false);
      onClose();
    } catch (err) {
      console.error("Error adding participant:", err);
    }
  };

  const removeParticipants = async () => {
    if (!currentRoom?.id || participantsToRemove.size === 0) return;

    try {
      const res = await fetch(
        `http://localhost:3004/getchatroom/${currentRoom.id}`,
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
        console.error("Failed to remove participants");
        return;
      }

      const updatedParticipants = currentRoom.participants.filter(
        (p) => !participantsToRemove.has(p.id)
      );
      onParticipantsUpdated(updatedParticipants);
      setParticipantsToRemove(new Set());
      setManagingParticipants(false);
      onClose();
    } catch (err) {
      console.error("Error removing participants:", err);
    }
  };

  const toggleParticipantSelection = (id: string) => {
    setParticipantsToRemove((prev) => {
      const newSet = new Set(prev);
      newSet.has(id) ? newSet.delete(id) : newSet.add(id);
      return newSet;
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-[100]">
      <div className="bg-white p-6 rounded-lg shadow max-w-sm w-full">
        <h3 className="text-lg font-semibold mb-4 text-right">مدیریت چت</h3>

        {renamingChat ? (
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
                onClick={() => setRenamingChat(false)}
                className="px-4 py-2 border rounded hover:bg-gray-100"
              >
                انصراف
              </button>
              <button
                onClick={renameChat}
                disabled={!newChatName.trim()}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
              >
                ذخیره
              </button>
            </div>
          </div>
        ) : managingParticipants ? (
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
                />
                <button
                  onClick={addParticipant}
                  disabled={!newParticipantId.trim()}
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  افزودن
                </button>
              </div>
            </div>

            <div className="mb-4">
              <h4 className="font-medium mb-2 text-right">حذف اعضا</h4>
              {currentRoom?.participants.filter((p) => p.id !== currentUserId)
                .length === 0 ? (
                <p className="text-gray-500 text-right">
                  هیچ عضو دیگری وجود ندارد
                </p>
              ) : (
                <>
                  <div className="max-h-40 overflow-y-auto border rounded p-2">
                    {currentRoom?.participants
                      .filter((p) => p.id !== currentUserId)
                      .map((participant) => (
                        <div
                          key={participant.id}
                          className="flex items-center justify-between p-2 hover:bg-gray-100 rounded"
                        >
                          <span>{participant.name}</span>
                          <input
                            type="checkbox"
                            checked={participantsToRemove.has(participant.id)}
                            onChange={() =>
                              toggleParticipantSelection(participant.id)
                            }
                            className="ml-2"
                          />
                        </div>
                      ))}
                  </div>
                  {participantsToRemove.size > 0 && (
                    <div className="flex justify-end mt-2">
                      <button
                        onClick={removeParticipants}
                        className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
                      >
                        حذف انتخاب‌ها ({participantsToRemove.size})
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                onClick={() => {
                  setManagingParticipants(false);
                  setNewParticipantId("");
                  setParticipantsToRemove(new Set());
                }}
                className="px-4 py-2 border rounded hover:bg-gray-100"
              >
                بستن
              </button>
            </div>
          </div>
        ) : confirmDeleteChat ? (
          <div className="mb-4 text-right">
            <p className="mb-4">
              آیا مطمئن هستید که می‌خواهید این چت را حذف کنید؟
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDeleteChat(false)}
                className="px-4 py-2 border rounded hover:bg-gray-100"
              >
                انصراف
              </button>
              <button
                onClick={deleteChat}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
              >
                حذف چت
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2 text-right">
            <button
              onClick={() => {
                setRenamingChat(true);
                setNewChatName(currentRoom?.name || "");
              }}
              className="w-full px-4 py-2 border-b hover:bg-gray-100 text-right"
            >
              تغییر نام چت
            </button>
            <button
              onClick={() => {
                setManagingParticipants(true);
                setParticipantsToRemove(new Set());
              }}
              className="w-full px-4 py-2 border-b hover:bg-gray-100 text-right"
            >
              مدیریت اعضا
            </button>
            <button
              onClick={() => setConfirmDeleteChat(true)}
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
      </div>
    </div>
  );
}