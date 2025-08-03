import { useEffect, useState } from "react";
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

export default function ChatList({ token, currentUserId, selectedChatId, onSelectChat }: Props) {
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const [loading, setLoading] = useState(false);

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

  return (
    <div className="w-1/2 border-r overflow-y-auto max-h-[600px]">
      <h2 className="font-bold p-4 border-b">چت‌ها</h2>
      {loading && <p className="p-4">در حال بارگذاری...</p>}
      {chatRooms.map((room) => {
        const lastMessage = room.messages[0];
        return (
          <div
            key={room.id}
            className={`p-3 cursor-pointer hover:bg-gray-100 flex flex-col border-b ${
              selectedChatId === room.id ? "bg-gray-200" : ""
            }`}
            onClick={() => onSelectChat(room.id)}
          >
            <div className="flex items-center gap-2">
              <UserAvatar name={getDisplayName(room)} />
              <div>
                <div className="font-semibold">{getDisplayName(room)}</div>
                <div className="text-xs text-gray-600 truncate max-w-xs">
                  {lastMessage ? lastMessage.content : "بدون پیام"}
                </div>
              </div>
            </div>
            {lastMessage && (
              <div className="text-xs text-gray-400 text-right mt-1">
                {new Date(lastMessage.createdAt).toLocaleTimeString()}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
