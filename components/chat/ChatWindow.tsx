import { useEffect, useState, useRef } from "react";
import MessageItem from "./MessageItem";
import { Socket } from "socket.io-client";
import ImageSelector from '@/components/uppy/imageselector';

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

type Participant = {
  id: string;
  name: string;
  imageUrl?: string;
};

type ChatRoom = {
  id: string;
  name: string | null;
  participants: Participant[];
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

  // Chat management modal states
  const [showChatMenu, setShowChatMenu] = useState(false);
  const [renamingChat, setRenamingChat] = useState(false);
  const [newChatName, setNewChatName] = useState("");
  const [confirmDeleteChat, setConfirmDeleteChat] = useState(false);
  const [managingParticipants, setManagingParticipants] = useState(false);
  const [newParticipantId, setNewParticipantId] = useState("");
  const [participantsToRemove, setParticipantsToRemove] = useState<Set<string>>(new Set());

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

    // Fetch chat room details including participants
    fetch(`http://localhost:3004/getchatroom/${chatRoomId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.chatRoom) {
          setChatRooms(prev => {
            const existing = prev.find(r => r.id === chatRoomId);
            if (existing) {
              return prev.map(r => r.id === chatRoomId ? data.chatRoom : r);
            }
            return [...prev, data.chatRoom];
          });
        }
      })
      .catch(console.error);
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
      // 1. First check if this is a server confirmation of our temp message
      if (message.tempId) {
        const existingTempIndex = msgs.findIndex(m => m.tempId === message.tempId);
        if (existingTempIndex >= 0) {
          // Replace the temp message with the confirmed one
          const updated = [...msgs];
          updated[existingTempIndex] = message;
          return updated;
        }
      }
      
      // 2. Check for duplicate real IDs (shouldn't happen but just in case)
      const existingRealIndex = msgs.findIndex(m => m.id === message.id);
      if (existingRealIndex >= 0) {
        return msgs; // Already have this message
      }

      // 3. This is a new message from another user
      return [...msgs, message];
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
  setReplyingTo(null);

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
        replyToId: replyingTo?.id,
        tempId,
      }),
    });

    if (!res.ok) {
      throw new Error("Failed to send message");
    }

    // The server will handle broadcasting via socket.io
  } catch (err) {
    console.error("Failed to send message:", err);
    // Remove the temp message if sending failed
    setMessages((prev) => prev.filter((m) => m.tempId !== tempId));
  }
};
  const deleteMessage = async (messageId: string) => {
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

  const currentRoom = chatRooms.find((room) => room.id === chatRoomId);

  const getDisplayName = (room: ChatRoom) => {
    if (room.name?.trim()) return room.name;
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

  // Chat management functions
  const renameChat = async () => {
    if (!chatRoomId || !newChatName.trim()) return;
    
    try {
    const res = await fetch(`http://localhost:3004/getchatroom/${chatRoomId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: newChatName.trim() }),
      });

      if (!res.ok) {
        console.error("Failed to rename chat");
        return;
      }

      setChatRooms(prev => prev.map(room => 
        room.id === chatRoomId ? { ...room, name: newChatName.trim() } : room
      ));
      setRenamingChat(false);
      setNewChatName("");
      setShowChatMenu(false);
    } catch (err) {
      console.error("Error renaming chat:", err);
    }
  };

  const deleteChat = async () => {
    if (!chatRoomId) return;
    
    try {
      const res = await fetch(`http://localhost:3004/getchatroom/${chatRoomId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        console.error("Failed to delete chat");
        return;
      }

      setChatRooms(prev => prev.filter(room => room.id !== chatRoomId));
      onSelectChat("null");
      setConfirmDeleteChat(false);
      setShowChatMenu(false);
    } catch (err) {
      console.error("Error deleting chat:", err);
    }
  };

  const addParticipant = async () => {
    if (!chatRoomId || !newParticipantId.trim()) return;
    
    try {
      const res = await fetch(`http://localhost:3004/getchatroom/${chatRoomId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ participantId: newParticipantId.trim() }),
      });

      if (!res.ok) {
        console.error("Failed to add participant");
        return;
      }

      const newParticipant = { id: newParticipantId, name: "New User" };
      setChatRooms(prev => prev.map(room => 
        room.id === chatRoomId 
          ? { ...room, participants: [...room.participants, newParticipant] } 
          : room
      ));
      setNewParticipantId("");
      setManagingParticipants(false);
      setShowChatMenu(false);
    } catch (err) {
      console.error("Error adding participant:", err);
    }
  };

  const removeParticipants = async () => {
    if (!chatRoomId || participantsToRemove.size === 0) return;
    
    try {
      const res = await fetch(`http://localhost:3004/getchatroom/${chatRoomId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ participantIds: Array.from(participantsToRemove) }),
      });

      if (!res.ok) {
        console.error("Failed to remove participants");
        return;
      }

      setChatRooms(prev => prev.map(room => 
        room.id === chatRoomId 
          ? { 
              ...room, 
              participants: room.participants.filter(p => !participantsToRemove.has(p.id)) 
            } 
          : room
      ));
      setParticipantsToRemove(new Set());
      setManagingParticipants(false);
      setShowChatMenu(false);
    } catch (err) {
      console.error("Error removing participants:", err);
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
    <div className="flex flex-col w-full h-full bg-gray-50 relative">
      {!chatRoomId ? (
        <div className="flex flex-1 items-center justify-center text-gray-400">
          چتی انتخاب نشده است
        </div>
      ) : (
        <>
          {/* Header */}
          <div className="sticky top-0 z-10 bg-white p-4 shadow-sm border-b flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setShowChatMenu(true)}
                className="text-gray-600 hover:text-gray-900"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <div className="text-lg font-semibold text-gray-800">
                {currentRoom ? getDisplayName(currentRoom) : "چت"}
              </div>
            </div>
            <button
              onClick={() => {
                if (selectionMode) setSelectedIds(new Set());
                setSelectionMode(!selectionMode);
              }}
              className="text-sm bg-blue-600 hover:bg-blue-700 text-white rounded px-3 py-1"
            >
              {selectionMode ? "لغو انتخاب" : "انتخاب پیام‌ها"}
            </button>
          </div>

          {/* Bulk delete banner */}
          {selectionMode && selectedIds.size > 0 && (
            <div className="bg-red-100 text-red-700 p-3 flex items-center justify-between px-4 border-b border-red-300">
              <p>{selectedIds.size} پیام انتخاب شده</p>
              <button
                onClick={() => setConfirmBulkDelete(true)}
                className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded"
              >
                حذف پیام‌ها
              </button>
            </div>
          )}

          {/* Message List */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
            {loading && (
              <div className="text-center text-gray-500">در حال بارگذاری...</div>
            )}
            {!loading && messages.length === 0 && (
              <div className="text-center text-gray-400">پیامی موجود نیست.</div>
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

          {/* Reply preview */}
          {replyingTo && (
            <div className="bg-blue-50 border-l-4 border-blue-600 p-3 text-sm relative">
              <button
                onClick={() => setReplyingTo(null)}
                className="absolute right-3 top-2 text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
              <p>
                پاسخ به <strong>{replyingTo.sender.name}</strong>:{" "}
                {replyingTo.content}
              </p>
            </div>
          )}

          {/* Message input */}
          {!selectionMode && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex p-3 border-t bg-white gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="flex-1 border rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="پیام خود را بنویسید..."
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded disabled:opacity-50"
              >
                ارسال
              </button>
            </form>
          )}

          {/* Bulk delete confirm modal */}
          {confirmBulkDelete && (
            <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
              <div className="bg-white p-6 rounded-lg shadow max-w-sm w-full text-right">
                <h3 className="text-lg font-semibold mb-2">حذف پیام‌ها</h3>
                <p className="mb-4">
                  آیا مطمئن هستید که می‌خواهید {selectedIds.size} پیام را حذف کنید؟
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

          {/* Context menu */}
          {contextMenu && (
            <div
              className="fixed z-50 bg-white border rounded shadow-lg text-sm w-48"
              style={{ top: contextMenu.y, left: contextMenu.x }}
            >
              <button
                onClick={() => {
                  setContextMenu(null);
                  setSelectionMode(true);
                  toggleSelectMessage(contextMenu.messageId);
                }}
                className="w-full px-4 py-2 text-right hover:bg-gray-100"
              >
                انتخاب پیام
              </button>
              <button
                onClick={() => {
                  setContextMenu(null);
                  deleteMessage(contextMenu.messageId);
                }}
                className="w-full px-4 py-2 text-right text-red-600 hover:bg-red-100"
              >
                حذف پیام
              </button>
            </div>
          )}

          {/* Chat Management Modal */}
          {showChatMenu && (
            <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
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
                      {currentRoom?.participants.filter(p => p.id !== currentUserId).length === 0 ? (
                        <p className="text-gray-500 text-right">هیچ عضو دیگری وجود ندارد</p>
                      ) : (
                        <>
                          <div className="max-h-40 overflow-y-auto border rounded p-2">
                            {currentRoom?.participants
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
                    <p className="mb-4">آیا مطمئن هستید که می‌خواهید این چت را حذف کنید؟</p>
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
                      onClick={() => setShowChatMenu(false)}
                      className="w-full px-4 py-2 mt-4 border-t hover:bg-gray-100 text-right"
                    >
                      بستن
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}