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
  type: "blog" | "product" | "content" | "general";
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

  // کنترل اسکرول
  const onScroll = () => {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    setAutoScroll(scrollHeight - scrollTop - clientHeight <= 50);
  };

  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTo({ top: containerRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [messages, autoScroll]);

  // بارگذاری از localStorage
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

  useEffect(() => {
    localStorage.setItem("chatHistory", JSON.stringify(chatList));
    if (currentChatId) localStorage.setItem("currentChatId", currentChatId);
  }, [chatList, currentChatId]);

  useEffect(() => {
    if (!currentChatId) {
      setMessages([]);
      return;
    }
    const chat = chatList.find((c) => c.id === currentChatId);
    setMessages(chat ? chat.messages : []);
    setReplyToMessage(null);
  }, [currentChatId, chatList]);

  useEffect(() => {
    if (currentChatId && pendingInput) {
      processSendMessage(pendingInput);
      setPendingInput(null);
    }
  }, [currentChatId, pendingInput]);

  const updateMessages = (newMessages: Message[]) => {
    setMessages(newMessages);
    if (!currentChatId) return;
    setChatList(prev =>
      prev.map(chat => chat.id === currentChatId ? { ...chat, messages: newMessages } : chat)
    );
  };

  const createNewChat = (type: Chat["type"] = "general") => {
    if (currentChatId) {
      setChatList(prev =>
        prev.map(chat => chat.id === currentChatId ? { ...chat, messages } : chat)
      );
    }
    const newChat: Chat = { id: Date.now().toString(), title: "چت جدید", type, messages: [] };
    setChatList(prev => [...prev, newChat]);
    setCurrentChatId(newChat.id);
    setMessages([]);
    setReplyToMessage(null);
  };

  const processSendMessage = async (messageContent: string) => {
    if (!messageContent.trim() || !currentChatId) return;
    const currentChat = chatList.find(c => c.id === currentChatId);
    if (!currentChat) return;

    const userMessage: Message = { id: Date.now(), role: "user", content: messageContent, replyTo: replyToMessage || undefined };
    const newMessages = [...messages, userMessage];
    updateMessages(newMessages);
    setReplyToMessage(null);
    setLoading(true);

    const aiMessageId = Date.now() + 1;
    const aiMessage: Message = { id: aiMessageId, role: "assistant", content: "" };
    updateMessages([...newMessages, aiMessage]);

    try {
      let systemPrompt = "";
      switch (currentChat.type) {
        case "blog":
          systemPrompt = "شما یک نویسنده بلاگ هستید. پاسخ‌ها را طولانی، مقاله‌ای و بخش‌بندی‌شده بدهید. هر بخش باید با # شروع شود، سپس یک خط خالی بیاید و توضیحات زیر آن نوشته شود.";
          break;
        case "product":
          systemPrompt = "شما یک مشاور محصول هستید. پاسخ‌ها باید کامل و آموزشی باشند. هر بخش با # شروع شود، سپس توضیحات در خط بعد بیایند.";
          break;
        case "content":
          systemPrompt = "شما یک تولیدکننده محتوا هستید. متن را با ساختار حرفه‌ای، هدینگ‌دار و پاراگرافی بنویس. هدینگ‌ها با # شروع شوند و توضیحات در خط بعد باشند.";
          break;
        case "general":
        default:
          systemPrompt = "شما یک دستیار عمومی هستید. جواب‌ها باید دوستانه، طولانی و هدینگ‌دار باشند. هدینگ‌ها با # شروع شوند و توضیحات در خط بعد باشند.";
          break;
      }

      const chatHistory = [...newMessages].slice(-20).map(m => ({ role: m.role, content: m.content }));

      const response = await fetch("/api/ai/generate-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: chatHistory,
          systemPrompt,
          max_tokens: 2500,
        }),
      });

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
          const lines = chunk.split("\n");
          for (let line of lines) {
            if (line.startsWith("data: ")) {
              const text = line.replace("data: ", "");
              if (text !== "[DONE]") {
                fullContent += text;
                updateMessages([...newMessages, { ...aiMessage, content: fullContent }]);
              }
            }
          }
        }
      }

      setChatList(prev =>
        prev.map(chat =>
          chat.id === currentChatId && chat.title === "چت جدید"
            ? { ...chat, title: userMessage.content.slice(0, 40) + (userMessage.content.length > 40 ? "..." : "") }
            : chat
        )
      );
    } catch (error) {
      updateMessages(messages.map(msg => msg.id === aiMessageId ? { ...msg, content: "خطا در دریافت پاسخ از سرور." } : msg));
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = () => {
    if (!input.trim()) return;
    if (!currentChatId) { setPendingInput(input); setInput(""); return; }
    processSendMessage(input);
    setInput("");
  };

  const handleSelectChat = (id: string) => {
    if (currentChatId) setChatList(prev => prev.map(chat => chat.id === currentChatId ? { ...chat, messages } : chat));
    setCurrentChatId(id);
  };

  const handleDeleteChat = (id: string) => {
    setChatList(prev => {
      const updated = prev.filter(chat => chat.id !== id);
      if (currentChatId === id) {
        if (updated.length > 0) { const last = updated[updated.length - 1]; setCurrentChatId(last.id); setMessages(last.messages); }
        else { setCurrentChatId(null); setMessages([]); }
      }
      setReplyToMessage(null);
      return updated;
    });
  };
  
  const handleReply = (message: Message) => setReplyToMessage(message);
  const cancelReply = () => setReplyToMessage(null);
  const copyToClipboard = (text: string) => { navigator.clipboard.writeText(text); setShowCopyPopup(true); setTimeout(() => setShowCopyPopup(false), 1500); };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } };

  return (
    <div className="flex h-screen relative">
      {showCopyPopup && <div className="fixed bottom-10 right-10 bg-black text-white px-4 py-2 rounded shadow-lg z-50 select-none animate-fadeInOut">متن کپی شد!</div>}

      {/* لیست چت‌ها */}
      <div className="w-64 border-r bg-white p-4 overflow-auto">
        <p className="font-bold mb-2">چت جدید بساز:</p>
        <div className="flex flex-col space-y-2 mb-4">
          <button onClick={() => createNewChat("blog")} className="w-full bg-green-600 text-white py-2 rounded">چت بلاگ 📝</button>
          <button onClick={() => createNewChat("product")} className="w-full bg-blue-600 text-white py-2 rounded">چت محصول 🛒</button>
          <button onClick={() => createNewChat("content")} className="w-full bg-purple-600 text-white py-2 rounded">چت محتوا 📚</button>
          <button onClick={() => createNewChat("general")} className="w-full bg-gray-600 text-white py-2 rounded">چت عمومی 💬</button>
        </div>

        <p className="font-bold mb-2">چت‌های موجود:</p>
        {chatList.length === 0 && <p className="text-gray-500 text-sm">چتی وجود ندارد.</p>}
        {chatList.map(chat => (
          <div key={chat.id} className={`p-2 rounded text-sm flex justify-between items-center cursor-pointer ${chat.id === currentChatId ? "bg-blue-100 font-bold" : "hover:bg-gray-100"}`}>
            <span onClick={() => handleSelectChat(chat.id)} className="flex-grow overflow-hidden whitespace-nowrap text-ellipsis">
              [{chat.type}] {chat.title}
            </span>
            <button onClick={() => handleDeleteChat(chat.id)} className="text-red-500 ml-2 hover:text-red-700" title="حذف چت">✕</button>
          </div>
        ))}
      </div>

      {/* بخش گفتگو */}
      <div ref={containerRef} onScroll={onScroll} className="flex-1 flex flex-col p-4 overflow-auto border rounded bg-gray-50">
        <div className="flex-grow">
          {messages.length === 0 && <p className="text-center text-gray-500">سلام! سوالت رو بپرس.</p>}
          {messages.map(msg => {
            const isAssistant = msg.role === "assistant";
            return (
              <div key={msg.id} className={`mb-3 flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`rounded px-4 py-2 max-w-[70%] whitespace-pre-line relative flex items-start ${msg.role === "user" ? "bg-blue-600 text-white" : "bg-gray-300 text-gray-900"}`}>
                  {msg.replyTo && (
                    <div className="bg-black-200 border-l-4 border-blue-400 px-2 py-1 mb-1 text-xs italic cursor-pointer w-full" onClick={() => { const el = document.getElementById(`msg-${msg.replyTo?.id}`); el?.scrollIntoView({ behavior: "smooth" }); }}>
                      {msg.replyTo.content.length > 100 ? msg.replyTo.content.slice(0, 100) + "..." : msg.replyTo.content}
                    </div>
                  )}
                  <div id={`msg-${msg.id}`} className="flex-grow" style={{ whiteSpace: "pre-line" }}>
                    {isAssistant ? (
                      msg.content.split("\n").map((line, idx) => {
                        if (line.startsWith("#")) {
                          return (
                            <h3 key={`h-${idx}`} className="font-bold mt-4 mb-2 text-lg text-blue-700">
                              {line.replace("#", "").trim()}
                            </h3>
                          );
                        } else if (line.trim()) {
                          return (
                            <p key={`p-${idx}`} className="mb-2 leading-relaxed">
                              {line.trim()}
                            </p>
                          );
                        }
                        return <br key={`br-${idx}`} />;
                      })
                    ) : (
                      msg.content
                    )}
                  </div>

                  {isAssistant && <button onClick={() => copyToClipboard(msg.content)} title="کپی متن" className="mr-2 text-gray-600 hover:text-gray-900 select-none">📋</button>}
                  <button className="absolute top-1 right-1 text-sm text-black-500 hover:text-gray-700" onClick={() => handleReply(msg)} title="ریپلای">↩</button>
                </div>
              </div>
            );
          })}
        </div>

        {/* ریپلای */}
        {replyToMessage && (
          <div className="bg-yellow-100 border border-yellow-400 text-yellow-800 px-4 py-2 rounded mb-2 flex justify-between items-center">
            <div><b>در حال ریپلای به:</b> {replyToMessage.content.length > 100 ? replyToMessage.content.slice(0, 100) + "..." : replyToMessage.content}</div>
            <button onClick={cancelReply} className="text-yellow-900 font-bold px-2" title="لغو ریپلای">✕</button>
          </div>
        )}

        {/* ورودی متن */}
        <div className="mt-2 flex items-center space-x-2 sticky bottom-0 bg-gray-50 pt-2 pb-2">
          <textarea rows={2} className="flex-grow border rounded p-2 resize-none" placeholder="پیام خود را بنویسید..." value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} disabled={loading} style={{ height: "auto", maxHeight: "80px" }} />
          <button onClick={sendMessage} disabled={loading || !input.trim()} className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50" type="button">{loading ? "در حال ارسال..." : "ارسال"}</button>
        </div>
      </div>

      <style>{`
        @keyframes fadeInOut { 0% {opacity:0;transform:translateY(20px);}10%{opacity:1;transform:translateY(0);}90%{opacity:1;transform:translateY(0);}100%{opacity:0;transform:translateY(20px);} }
        .animate-fadeInOut { animation: fadeInOut 1.5s ease forwards; }
      `}</style>
    </div>
  );
}
