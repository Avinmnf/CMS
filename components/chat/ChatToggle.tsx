// components/ChatToggle.tsx
"use client";

import { useState } from "react";
import { useSocket } from "@/context/SocketContext";
import ChatApp from "./ChatApp";

type Props = {
  currentUserId: string;
};

export default function ChatToggle({ currentUserId }: Props) {
  const { token } = useSocket();
  const [open, setOpen] = useState(false);

  if (!token) return null; // hide if no token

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
        className={`fixed bottom-25 left-20 z-50 w-[660px] h-[600px] bg-white dark:bg-gray-800 shadow-lg rounded-lg transition-transform duration-300 ${
          open ? "translate-y-0 opacity-100" : "translate-y-[110%] opacity-0 pointer-events-none"
        } flex flex-col`}
      >
        {/* Add ChatApp component inside */}
        <ChatApp currentUserId={currentUserId} />
      </div>
    </>
  );
}
