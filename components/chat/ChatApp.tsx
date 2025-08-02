import { useState } from "react";
import ChatList from "./ChatList";
import ChatWindow from "./ChatWindow";
import { useSocket } from "@/context/SocketContext";
import CreateChatRoom from "./createchatroom";

type Props = {
  currentUserId: string;
};

export default function ChatApp({ currentUserId }: Props) {
  const { socket, token } = useSocket();
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0); // for reloading chat list

  const handleRoomCreated = (roomId: string) => {
    setShowCreateRoom(false);
    setSelectedChatId(roomId);
    setRefreshKey(prev => prev + 1);
  };

  return (
    <>
      <div className="flex h-screen w-full relative">
        <ChatList
          token={token}
          currentUserId={currentUserId}
          selectedChatId={selectedChatId}
          onSelectChat={setSelectedChatId}
          key={refreshKey} // refresh when new room is created
        />

        <ChatWindow
          token={token}
          chatRoomId={selectedChatId}
          currentUserId={currentUserId}
          socket={socket}
        />

        {/* Floating Button */}
        <button
          onClick={() => setShowCreateRoom(true)}
          className="fixed bottom-6 left-6 z-50 w-12 h-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-3xl shadow-lg flex items-center justify-center"
          title="ایجاد چت روم جدید"
        >
          +
        </button>
      </div>

      {/* Modal for CreateChatRoom */}
      {showCreateRoom && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex justify-center items-center">
          <div className="bg-white dark:bg-gray-800 p-6 rounded shadow-lg w-full max-w-xl relative">
            <button
              onClick={() => setShowCreateRoom(false)}
              className="absolute top-2 left-2 text-gray-500 hover:text-gray-800 dark:hover:text-white"
              title="بستن"
            >
              ✕
            </button>
            <CreateChatRoom onRoomCreated={handleRoomCreated} />
          </div>
        </div>
      )}
    </>
  );
}
