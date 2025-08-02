import { useEffect, useRef, useState } from "react";
import { createSocket } from "./utils/socket";

type Message = {
  id: string;
  content: string;
  createdAt: string;
  sender: { id: string; name: string };
};

type ChatProps = {
  token: string;
  userName: string;
  roomId: string;
};

export default function Chat({ token, userName, roomId }: ChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const socketRef = useRef<any>(null);

  useEffect(() => {
    // Fetch messages on mount
    const fetchMessages = async () => {
      try {
        const res = await fetch(
          `http://localhost:3004/messages/messages/${roomId}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        const data = await res.json();
        setMessages(data.messages || []);
      } catch (err) {
        console.error("Error fetching messages:", err);
      }
    };

    fetchMessages();
  }, [roomId]);

  useEffect(() => {
    const socket = createSocket(token);
    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("Connected to chat server");
      socket.emit("join-room", roomId);
    });

    socket.on("new-message", (msg: Message) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on("disconnect", () => {
      console.log("Disconnected from chat server");
    });

    return () => {
      socket.disconnect();
    };
  }, [token, roomId]);

  const sendMessage = () => {
    if (!input.trim()) return;
    socketRef.current.emit("send-message", {
      chatRoomId: roomId,
      content: input.trim(),
    });
    setInput("");
  };

  return (
    <div className="max-w-lg mx-auto mt-6 border rounded p-4 shadow">
      <h2 className="text-xl font-semibold mb-4 text-center">
        Chat Room: {roomId}
      </h2>
      <div className="h-64 overflow-y-auto border p-2 mb-4 space-y-2 bg-white">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`p-2 rounded-md ${
              msg.sender.name === userName
                ? "bg-blue-100 text-right"
                : "bg-gray-100 text-left"
            }`}
          >
            <div className="text-sm font-bold">{msg.sender.name}</div>
            <div>{msg.content}</div>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          className="flex-1 border rounded px-3 py-2"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message..."
          onKeyDown={(e) => {
            if (e.key === "Enter") sendMessage();
          }}
        />
        <button
          onClick={sendMessage}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Send
        </button>
      </div>
    </div>
  );
}
