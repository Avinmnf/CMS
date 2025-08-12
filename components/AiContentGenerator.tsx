"use client";

import React, { useEffect, useRef, useState } from "react";

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
  replyTo?: Message;
};

type Chat = {
  id: string;
  title: string;
  messages: Message[];
};

export default function ChatPage() {
  const [chatList, setChatList] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [replyToMessage, setReplyToMessage] = useState<Message | null>(null);
  const [showCopyPopup, setShowCopyPopup] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [pendingInput, setPendingInput] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // کنترل اسکرول خودکار
  const onScroll = () => {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
    setAutoScroll(distanceFromBottom <= 50);
  };

  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, autoScroll]);

  // بارگذاری داده‌ها از localStorage هنگام شروع صفحه
  useEffect(() => {
    const storedChats = localStorage.getItem("chatHistory");
    const storedChatId = localStorage.getItem("currentChatId");

    if (storedChats) {
      try {
        const parsedChats = JSON.parse(storedChats) as Chat[];
        setChatList(parsedChats);

        if (storedChatId) {
          const foundChat = parsedChats.find((c) => c.id === storedChatId);
          if (foundChat) {
            setCurrentChatId(foundChat.id);
            setMessages(foundChat.messages);
            return;
          }
        }

        if (parsedChats.length > 0) {
          const lastChat = parsedChats[parsedChats.length - 1];
          setCurrentChatId(lastChat.id);
          setMessages(lastChat.messages);
        }
      } catch {
        localStorage.removeItem("chatHistory");
        localStorage.removeItem("currentChatId");
      }
    }
  }, []);

  // ذخیره در localStorage هنگام تغییر لیست چت‌ها یا چت جاری
  useEffect(() => {
    localStorage.setItem("chatHistory", JSON.stringify(chatList));
    if (currentChatId) localStorage.setItem("currentChatId", currentChatId);
  }, [chatList, currentChatId]);

  // وقتی currentChatId تغییر کرد پیام‌ها را بارگذاری کن
  useEffect(() => {
    if (!currentChatId) {
      setMessages([]);
      return;
    }
    const chat = chatList.find((c) => c.id === currentChatId);
    if (chat) {
      setMessages(chat.messages);
    } else {
      setMessages([]);
    }
    setReplyToMessage(null);
  }, [currentChatId, chatList]);

  // وقتی چت جدید ساخته شد و pendingInput مقدار داشت، پیام رو ارسال کن
  useEffect(() => {
    if (currentChatId && pendingInput) {
      processSendMessage(pendingInput);
      setPendingInput(null);
    }
  }, [currentChatId, pendingInput]);

  // به‌روزرسانی پیام‌ها در state و chatList
const updateMessages = (newMessages: Message[]) => {
  setMessages(newMessages);

  if (!currentChatId) return;

  setChatList((prev) => {
    const updated = prev.map((chat) =>
      chat.id === currentChatId ? { ...chat, messages: newMessages } : chat
    );
    localStorage.setItem("chatHistory", JSON.stringify(updated));
    localStorage.setItem("currentChatId", currentChatId);
    return updated;
  });
};


  // ساخت چت جدید
  const createNewChat = () => {
    if (currentChatId) {
      setChatList((prev) =>
        prev.map((chat) =>
          chat.id === currentChatId ? { ...chat, messages } : chat
        )
      );
    }
    const newChat: Chat = {
      id: Date.now().toString(),
      title: "چت جدید",
      messages: [],
    };
    setChatList((prev) => [...prev, newChat]);
    setCurrentChatId(newChat.id);
    setMessages([]);
    setReplyToMessage(null);
  };

  // ارسال پیام واقعی
  const processSendMessage = async (messageContent: string) => {
    if (!messageContent.trim()) return;

    const userMessage: Message = {
      id: Date.now(),
      role: "user",
      content: messageContent,
      replyTo: replyToMessage || undefined,
    };

    const newMessages = [...messages, userMessage];
    updateMessages(newMessages);
    setReplyToMessage(null);
    setLoading(true);

    const aiMessageId = Date.now() + 1;
    const aiMessage: Message = {
      id: aiMessageId,
      role: "assistant",
      content: "",
    };

    updateMessages([...newMessages, aiMessage]);

    try {
      const chatHistory = [...newMessages].slice(-20).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await fetch("/api/ai/generate-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: chatHistory }),
      });

      if (!response.ok) throw new Error("خطا در دریافت پاسخ از سرور");
      if (!response.body) throw new Error("ReadableStream پشتیبانی نمی‌شود");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let fullContent = "";

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          fullContent += chunk;

          updateMessages([...newMessages, { ...aiMessage, content: fullContent }]);
        }
      }

      // تغییر عنوان چت براساس اولین پیام کاربر اگر عنوان هنوز "چت جدید" باشد
      if (currentChatId) {
        setChatList((prev) =>
          prev.map((chat) => {
            if (chat.id === currentChatId) {
              if (chat.title === "چت جدید") {
                return {
                  ...chat,
                  title:
                    userMessage.content.length > 40
                      ? userMessage.content.slice(0, 40) + "..."
                      : userMessage.content,
                };
              }
            }
            return chat;
          })
        );
      }
    } catch (error) {
      updateMessages(
        messages.map((msg) =>
          msg.id === aiMessageId
            ? { ...msg, content: "خطا در دریافت پاسخ از سرور." }
            : msg
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // متد اصلی ارسال پیام؛ اگر چتی نباشد ابتدا چت جدید می‌سازد و پیام را در pendingInput قرار می‌دهد
  const sendMessage = () => {
    if (!input.trim()) return;

    if (!currentChatId) {
      createNewChat();
      setPendingInput(input);
      setInput("");
      return;
    }

    processSendMessage(input);
    setInput("");
  };

  // انتخاب چت از سایدبار
  const handleSelectChat = (id: string) => {
    if (currentChatId) {
      setChatList((prev) =>
        prev.map((chat) =>
          chat.id === currentChatId ? { ...chat, messages } : chat
        )
      );
    }
    setCurrentChatId(id);
  };

  // حذف چت
  const handleDeleteChat = (id: string) => {
    setChatList((prev) => {
      const updated = prev.filter((chat) => chat.id !== id);

      if (currentChatId === id) {
        if (updated.length > 0) {
          const last = updated[updated.length - 1];
          setCurrentChatId(last.id);
          setMessages(last.messages);
        } else {
          setCurrentChatId(null);
          setMessages([]);
        }
      }

      setReplyToMessage(null);
      return updated;
    });
  };

  const handleReply = (message: Message) => {
    setReplyToMessage(message);
  };

  const cancelReply = () => {
    setReplyToMessage(null);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setShowCopyPopup(true);
      setTimeout(() => setShowCopyPopup(false), 1500);
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex h-screen relative">
      {showCopyPopup && (
        <div className="fixed bottom-10 right-10 bg-black text-white px-4 py-2 rounded shadow-lg z-50 select-none animate-fadeInOut">
          متن کپی شد!
        </div>
      )}

      <div className="w-64 border-r bg-white p-4 overflow-auto">
        <button
          onClick={createNewChat}
          className="w-full mb-4 bg-green-600 text-white py-2 rounded"
        >
          چت جدید +
        </button>
        {chatList.length === 0 && (
          <p className="text-gray-500 text-sm">چتی وجود ندارد.</p>
        )}
        {chatList.map((chat) => (
          <div
            key={chat.id}
            className={`p-2 rounded text-sm flex justify-between items-center cursor-pointer ${
              chat.id === currentChatId
                ? "bg-blue-100 font-bold"
                : "hover:bg-gray-100"
            }`}
          >
            <span
              onClick={() => handleSelectChat(chat.id)}
              className="flex-grow overflow-hidden whitespace-nowrap text-ellipsis"
            >
              {chat.title}
            </span>
            <button
              onClick={() => handleDeleteChat(chat.id)}
              className="text-red-500 ml-2 hover:text-red-700"
              title="حذف چت"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div
        ref={containerRef}
        onScroll={onScroll}
        className="flex-1 flex flex-col p-4 overflow-auto border rounded bg-gray-50"
        
      >
        <div className="flex-grow">
          {messages.length === 0 && (
            <p className="text-center text-gray-500">سلام! سوالت رو بپرس.</p>
          )}
          {messages.map((msg) => {
            const isAssistant = msg.role === "assistant";
            return (
              <div
                key={msg.id}
                className={`mb-3 flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`rounded px-4 py-2 max-w-[70%] whitespace-pre-line relative flex items-start ${
                    msg.role === "user"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-300 text-gray-900"
                  }`}
                >
                  {msg.replyTo && (
                    <div
                      className="bg-black-200 border-l-4 border-blue-400 px-2 py-1 mb-1 text-xs italic cursor-pointer w-full"
                      onClick={() => {
                        const el = document.getElementById(
                          `msg-${msg.replyTo?.id}`
                        );
                        el?.scrollIntoView({ behavior: "smooth" });
                      }}
                    >
                      {msg.replyTo.content.length > 100
                        ? msg.replyTo.content.slice(0, 100) + "..."
                        : msg.replyTo.content}
                    </div>
                  )}
                  <div
                    id={`msg-${msg.id}`}
                    className="flex-grow"
                    style={{ whiteSpace: "pre-line" }}
                  >
                    {msg.content}
                  </div>

                  {isAssistant && (
                    <button
                      onClick={() => copyToClipboard(msg.content)}
                      title="کپی متن"
                      className="mr-2 text-gray-600 hover:text-gray-900 select-none"
                    >
                      📋
                    </button>
                  )}
                  <button
                    className="absolute top-1 right-1 text-sm text-black-500 hover:text-gray-700"
                    onClick={() => handleReply(msg)}
                    title="ریپلای"
                  >
                    ↩
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {replyToMessage && (
          <div className="bg-yellow-100 border border-yellow-400 text-yellow-800 px-4 py-2 rounded mb-2 flex justify-between items-center">
            <div>
              <b>در حال ریپلای به:</b>{" "}
              {replyToMessage.content.length > 100
                ? replyToMessage.content.slice(0, 100) + "..."
                : replyToMessage.content}
            </div>
            <button
              onClick={cancelReply}
              className="text-yellow-900 font-bold px-2"
              title="لغو ریپلای"
            >
              ✕
            </button>
          </div>
        )}

        <div className="mt-2 flex items-center space-x-2 sticky bottom-0 bg-gray-50 pt-2 pb-2">
          <textarea
            rows={2}
            className="flex-grow border rounded p-2 resize-none"
            placeholder="پیام خود را بنویسید..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading}
            style={{ height: "auto", maxHeight: "80px" }}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
            type="button"
          >
            {loading ? "در حال ارسال..." : "ارسال"}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fadeInOut {
          0% {opacity: 0; transform: translateY(20px);}
          10% {opacity: 1; transform: translateY(0);}
          90% {opacity: 1; transform: translateY(0);}
          100% {opacity: 0; transform: translateY(20px);}
        }
        .animate-fadeInOut {
          animation: fadeInOut 1.5s ease forwards;
        }
      `}</style>
    </div>
  );
}
