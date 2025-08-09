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
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <>
      <div className="flex  flex-col sm:flex-row h-[700px] w-full relative bg-gray-50 rounded-2xl">
        <ChatList
          token={token}
          currentUserId={currentUserId}
          selectedChatId={selectedChatId}
          onSelectChat={setSelectedChatId}
          key={refreshKey}
          socket={socket}
        />

        <ChatWindow
          token={token}
          chatRoomId={selectedChatId}
          currentUserId={currentUserId}
          socket={socket}
          onSelectChat={setSelectedChatId}
        />

        {/* Floating Button */}
        <button
          onClick={() => setShowCreateRoom(true)}
          className="fixed bottom-4 right-4 z-50 w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-4xl shadow-lg flex items-center justify-center"
          title="ایجاد چت روم جدید"
          aria-label="ایجاد چت روم جدید"
        >
          +
        </button>
      </div>

      {/* Modal for CreateChatRoom */}
      {showCreateRoom && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex justify-center items-center p-4">
          <div className="bg-white dark:bg-gray-800 p-6 rounded shadow-lg w-full max-w-xl relative">
            <button
              onClick={() => setShowCreateRoom(false)}
              className="absolute top-2 left-2 text-gray-500 hover:text-gray-800 dark:hover:text-white"
              title="بستن"
              aria-label="بستن"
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

