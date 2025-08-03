import { useEffect, useState, useRef } from "react";
import MessageItem from "./MessageItem";
import { Socket } from "socket.io-client";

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
};

type Props = {
  token: string;
  chatRoomId: string | null;
  currentUserId: string;
  socket: Socket | null;
};

export default function ChatWindow({
  token,
  chatRoomId,
  currentUserId,
  socket,
}: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load messages when chatRoomId changes
  useEffect(() => {
    if (!chatRoomId) {
      setMessages([]);
      return;
    }

    setLoading(true);
    fetch(`http://localhost:3004/messages/${chatRoomId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.messages && Array.isArray(data.messages)) {
          setMessages(data.messages);
        } else {
          setMessages([]);
          console.warn("No messages field or not array:", data);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load messages", err);
        setLoading(false);
      });
  }, [chatRoomId, token]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Listen for new messages via socket.io
  useEffect(() => {
    if (!socket || !chatRoomId) return;

    const handleNewMessage = (message: Message) => {
      if (!message || !message.id || !message.sender) return;
      if (message.chatRoomId && message.chatRoomId !== chatRoomId) return;

      setMessages((msgs) => {
        const exists = msgs.find((m) => m.id === message.id);
        if (exists) return msgs; // prevent duplicates
        return [...msgs, message];
      });
    };

    socket.on("new-message", handleNewMessage);
    socket.emit("join-room", chatRoomId);

    return () => {
      socket.off("new-message", handleNewMessage);
    };
  }, [socket, chatRoomId]);

  // Send message handler
  const sendMessage = async () => {
    if (!input.trim() || !chatRoomId) return;

    const messageToSend = input.trim();
    setInput("");

    // Optimistic UI with tempId
    const tempId = "temp-" + Math.random().toString(36).slice(2);

    const tempMessage: Message = {
      id: tempId,
      content: messageToSend,
      createdAt: new Date().toISOString(),
      sender: {
        id: currentUserId,
        name: "شما",
      },
      chatRoomId,
      tempId,
    };

    setMessages((prev) => [...prev, tempMessage]);

    try {
      const res = await fetch("http://localhost:3004/sendmessage", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chatRoomId,
          content: messageToSend,
          senderId: currentUserId,
        }),
      });

      const text = await res.text();

      try {
        const createdMessage: Message = JSON.parse(text);

        // Replace temp message with server message
        setMessages((prev) =>
          prev.map((msg) => (msg.tempId === tempId ? createdMessage : msg))
        );
      } catch (err) {
        console.error("❌ Invalid JSON from server:", text);
      }
    } catch (err) {
      console.error("❌ Failed to send message:", err);
    }
  };

  return (
    <div className="flex flex-col flex-1 border-l p-4">
      {!chatRoomId ? (
        <div className="text-center mt-20 text-gray-500">چتی انتخاب نشده است</div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto mb-4 max-h-[500px]">
            {loading && <p>در حال بارگذاری پیام‌ها...</p>}
            {messages.map((msg) => (
              <MessageItem
                key={msg.id}
                message={msg}
                currentUserId={currentUserId}
              />
            ))}
            <div ref={messagesEndRef} />
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex border rounded p-2"
              placeholder="پیام خود را بنویسید..."
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            />
            <button
              onClick={sendMessage}
              disabled={!input.trim()}
              className="bg-blue-600 text-white px-4 rounded disabled:opacity-50"
            >
              ارسال
            </button>
          </div>
        </>
      )}
    </div>
  );
}
