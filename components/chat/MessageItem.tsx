import React, { useMemo } from "react";
import UserAvatar from "./UserAvatar";

type Message = {
  id: string;
  content: string;
  createdAt?: string;
  sender?: {
    id: string;
    name: string;
  };
};

type Props = {
  message: Message;
  currentUserId: string;
};

export default function MessageItem({ message, currentUserId }: Props) {
  const isMe = message.sender?.id === currentUserId;

  const formattedTime = useMemo(() => {
    const timeStr = message.createdAt ?? "";
    const parsed = Date.parse(timeStr);
    if (!timeStr || isNaN(parsed)) return null;
    return new Date(parsed).toLocaleTimeString("fa-IR");
  }, [message.createdAt]);

  return (
    <div className={`flex ${isMe ? "justify-start" : "justify-end"} mb-2`}>
      {!isMe && message.sender?.name && (
        <UserAvatar name={message.sender.name} />
      )}

      <div
        className={`max-w-xs px-4 py-2 rounded-lg ${
          isMe ? "bg-green-100 text-black" : "bg-gray-200 text-gray-900"
        } ml-2`}
      >
        {message.sender?.name && (
          <p className="text-sm text-blue-500">{message.sender.name}</p>
        )}
        <p>{message.content}</p>
        <small className="block text-xs mt-1 text-gray-700">
          {formattedTime ?? "در حال ارسال..."}
        </small>
      </div>
    </div>
  );
}
