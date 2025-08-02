import React from "react";
import UserAvatar from "./UserAvatar";
type Message = {
  id: string;
  content: string;
  createdAt: string;
  sender: {
    id: string;
    name: string;
  };
};

type Props = {
  message: Message;
  currentUserId: string;
};

export default function MessageItem({ message, currentUserId }: Props) {
  const isMe = message.sender.id === currentUserId;
  return (
    <div className={`flex ${isMe ? 'justify-start' : 'justify-end'} mb-2`}>
      {!isMe && <UserAvatar name={message.sender.name} />}
      <div
        className={`max-w-xs px-4 py-2 rounded-lg ${
            isMe ? 'bg-green-100 text-black' : 'bg-gray-200 text-gray-900'
            } ml-2`}
            >
          <p className="text-sm text-blue-500">{message.sender.name}</p>
        <p>{message.content}</p>
        <small className="block text-xs mt-1 text-gray-700">
          {new Date(message.createdAt).toLocaleTimeString('fa-IR')}
        </small>
      </div>
    </div>
  );
}
