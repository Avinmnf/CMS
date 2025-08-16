"use client";

import { useState, useRef, useEffect } from "react";
import { useSocket } from "@/context/SocketContext";
import ChatApp from "./ChatApp";

type Props = {
  currentUserId: string;
};

export default function ChatToggle({ currentUserId }: Props) {
  const { token } = useSocket();
  const [open, setOpen] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  if (!token) return null; // hide if no token

  // Close chat if clicked outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (chatRef.current && !chatRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  return (
    <>
      {/* Floating chat button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-10 left-10 z-50 w-14 h-14 rounded-full bg-blue-600 text-white shadow-lg flex items-center justify-center hover:bg-blue-700"
        aria-label="Toggle Chat"
      >
        💬
      </button>

      {/* Chat panel - slide in/out */}
      <div
        ref={chatRef}
        className={`fixed bottom-[80px] left-20 z-50 w-[70%] bg-white dark:bg-gray-800 shadow-lg rounded-lg transition-transform duration-300 ${
          open
            ? "translate-y-0 opacity-100"
            : "translate-y-[110%] opacity-0 pointer-events-none"
        } flex flex-col`}
      >
        <ChatApp currentUserId={currentUserId} />
      </div>
    </>
  );
}
