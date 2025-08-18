import { useState, useEffect } from "react";

type User = {
  id: string;
  name: string;
  email: string;
  role?: {
    id: string;
    name: string;
  };
};

type Participant = {
  id: string;
  name: string;
  email?: string;
  imageUrl?: string;
  isActive?: boolean;
};

type ChatManagementModalProps = {
  currentRoom:
    | {
        id: string;
        name: string | null;
        participants: Participant[];
      }
    | undefined;
  currentUserId: string;
  token: string;
  onClose: () => void;
  onChatRenamed: (newName: string) => void;
  onChatDeleted: () => void;
  onParticipantsUpdated: (updatedParticipants: Participant[]) => void;
  socket: any;
};

export default function ChatManagementModal({
  currentRoom,
  currentUserId,
  token,
  onClose,
  onChatRenamed,
  onChatDeleted,
  onParticipantsUpdated,
  socket,
}: ChatManagementModalProps) {
  const [renamingChat, setRenamingChat] = useState(false);
  const [newChatName, setNewChatName] = useState(currentRoom?.name || "");
  const [confirmDeleteChat, setConfirmDeleteChat] = useState(false);
  const [managingParticipants, setManagingParticipants] = useState(false);
  const [newParticipantId, setNewParticipantId] = useState("");
  const [participantsToRemove, setParticipantsToRemove] = useState<Set<string>>(
    new Set()
  );
  const [participants, setParticipants] = useState<Participant[]>(
    currentRoom?.participants || []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

// --- Add this near the top level of your component ---
useEffect(() => {
  if (!searchQuery.trim()) {
    setSearchResults([]);
    return;
  }

  const timeoutId = setTimeout(async () => {
    setSearchLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_CHAT_HTTP_BASE}/users?search=${encodeURIComponent(searchQuery)}` ||
        `http://localhost:3004/users?search=${encodeURIComponent(searchQuery)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error("Failed to fetch users");

      const data = await res.json();
      setSearchResults(
        data.users.filter((user: User) => !participants.some((p) => p.id === user.id))
      );
    } catch (err) {
      console.error(err);
    } finally {
      setSearchLoading(false);
    }
  }, 300); // debounce

  return () => clearTimeout(timeoutId);
}, [searchQuery, participants, token]);


  // Fetch participants and available users when modal opens
  useEffect(() => {
    if (!currentRoom?.id) return;

    const fetchParticipants = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_CHAT_HTTP_BASE}/chatroom-participants/${currentRoom.id}` ||
          `http://localhost:3004/chatroom-participants/${currentRoom.id}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) throw new Error("Failed to fetch participants");

        const data: Participant[] = await res.json();
        setParticipants(data);

        const activeIds = new Set(
          data.filter((p) => p.isActive).map((p) => p.id)
        );
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.error("[Participants] Failed to load data", message);
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    fetchParticipants();
  }, [currentRoom?.id, token]);

  // Socket.IO listeners for participant updates
  useEffect(() => {
    if (!socket || !currentRoom?.id) return;

    const handleAdded = (data: {
      participant: Participant;
      chatRoomId: string;
    }) => {
      if (data.chatRoomId !== currentRoom.id) return;
      setParticipants((prev) =>
        prev.some((p) => p.id === data.participant.id)
          ? prev
          : [...prev, data.participant]
      );
      onParticipantsUpdated([...participants, data.participant]);
    };

    const handleRemoved = (data: { userId: string; chatRoomId: string }) => {
      if (data.chatRoomId !== currentRoom.id) return;
      const updated = participants.filter((p) => p.id !== data.userId);
      setParticipants(updated);

      onParticipantsUpdated(updated);
    };



    socket.on("participant-added", handleAdded);
    socket.on("participant-removed", handleRemoved);
    return () => {
      socket.off("participant-added", handleAdded);
      socket.off("participant-removed", handleRemoved);
    };
  }, [socket, currentRoom?.id, participants, onParticipantsUpdated]);

  const renameChat = async () => {
    if (!currentRoom?.id || !newChatName.trim()) return;

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_CHAT_HTTP_BASE}/getchatroom/${currentRoom.id}` ||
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
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to rename chat");
      }

      onChatRenamed(newChatName.trim());
      setRenamingChat(false);
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("Failed to load data", message);
      setError(message);
    }
  };

  const deleteChat = async () => {
    if (!currentRoom?.id) return;

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_CHAT_HTTP_BASE}/getchatroom/${currentRoom.id}` ||
        `http://localhost:3004/getchatroom/${currentRoom.id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to delete chat");
      }

      onChatDeleted();
      setConfirmDeleteChat(false);
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("Failed to load data", message);
      setError(message);
    }
  };

  const addParticipant = async () => {
    if (!currentRoom?.id || !newParticipantId.trim()) return;

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_CHAT_HTTP_BASE}/chatroom-participants/${currentRoom.id}` ||
        `http://localhost:3004/chatroom-participants/${currentRoom.id}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ userId: newParticipantId.trim() }),
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to add participant");
      }

      const updatedRoom = await res.json();
      onParticipantsUpdated(updatedRoom.participants);
      setNewParticipantId("");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("Failed to load data", message);
      setError(message);
    }
  };

  const removeParticipants = async () => {
    if (!currentRoom?.id || participantsToRemove.size === 0) return;

    try {
      // Convert to array and remove each participant
      const removePromises = Array.from(participantsToRemove).map((userId) =>
        fetch(`${process.env.NEXT_PUBLIC_CHAT_HTTP_BASE}/chatroom-participants/${currentRoom.id}/${userId}` ||
          `http://localhost:3004/chatroom-participants/${currentRoom.id}/${userId}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          }
        )
      );

      const results = await Promise.all(removePromises);

      // Check if any deletions failed
      const failed = results.some((res) => !res.ok);
      if (failed) {
        throw new Error("Some participants could not be removed");
      }



      // Update local state
      const updatedParticipants = participants.filter(
        (p) => !participantsToRemove.has(p.id)
      );
      setParticipants(updatedParticipants);
      onParticipantsUpdated(updatedParticipants);
      setParticipantsToRemove(new Set());
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("Failed to load data", message);
      setError(message);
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

        {error && (
          <div className="mb-4 p-2 bg-red-100 text-red-700 rounded text-right">
            {error}
          </div>
        )}

        {loading && (
          <div className="mb-4 text-center text-gray-500">
            در حال بارگذاری...
          </div>
        )}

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
              <div className="flex flex-col gap-2">
                <input
                  type="text"
                  placeholder="نام یا ایمیل کاربر"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="border rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={loading}
                />
                {searchLoading && (
                  <p className="text-gray-500 text-sm">در حال جستجو...</p>
                )}
                {searchResults.length > 0 && (
                  <div className="border rounded max-h-40 overflow-y-auto">
                    {searchResults.map((user) => (
                      <div
                        key={user.id}
                        className="p-2 hover:bg-gray-100 flex justify-between items-center cursor-pointer"
                        onClick={() => {
                          setNewParticipantId(user.id);
                          setSearchQuery(user.name || user.email || "");
                        }}
                      >
                        <span>
                          {user.name} ({user.email})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                <button
                  onClick={addParticipant}
                  disabled={!newParticipantId || loading}
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 mt-2"
                >
                  افزودن
                </button>
              </div>
            </div>

            <div className="mb-4">
              <h4 className="font-medium mb-2 text-right">حذف اعضا</h4>
              {participants.filter((p) => p.id !== currentUserId).length ===
              0 ? (
                <p className="text-gray-500 text-right">
                  هیچ عضو دیگری وجود ندارد
                </p>
              ) : (
                <>
                  <div className="max-h-40 overflow-y-auto border rounded p-2">
                    {participants
                      .filter((p) => p.id !== currentUserId)
                      .map((participant) => (
                        <div
                          key={participant.id}
                          className="flex items-center justify-between p-2 hover:bg-gray-100 rounded"
                        >
                          <div className="flex items-center gap-2">
                            <span>{participant.name}</span>
                            <span
                              className="inline-block w-2 h-2 rounded-ful"
                            />
                          </div>
                          <input
                            type="checkbox"
                            checked={participantsToRemove.has(participant.id)}
                            onChange={() =>
                              toggleParticipantSelection(participant.id)
                            }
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
                  setError("");
                }}
                className="px-4 py-2 border rounded hover:bg-gray-100"
                disabled={loading}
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
                setError("");
              }}
              className="w-full px-4 py-2 border-b hover:bg-gray-100 text-right"
            >
              تغییر نام چت
            </button>
            <button
              onClick={() => {
                setManagingParticipants(true);
                setError("");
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
