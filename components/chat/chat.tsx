'use client';

import { useEffect, useState, useRef } from 'react';

export default function LiveChat() {
  const [messages, setMessages] = useState<string[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('cmsToken'); // assuming you store JWT here
    if (!token) {
      console.error('JWT token not found');
      return;
    }

    const socket = new WebSocket('ws://localhost:4000'); // your live chat server
    socketRef.current = socket;

    socket.onopen = () => {
      console.log('Connected to chat server');
      socket.send(JSON.stringify({ type: 'AUTH', token }));
    };

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'MESSAGE') {
        setMessages((prev) => [...prev, data.text]);
      }
    };

    socket.onerror = (err) => {
      console.error('WebSocket error', err);
    };

    socket.onclose = () => {
      console.log('WebSocket closed');
    };

    return () => {
      socket.close();
    };
  }, []);

  const sendMessage = () => {
    const socket = socketRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'MESSAGE', text: messageInput }));
      setMessageInput('');
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>Live Chat</h2>
      <div style={{ border: '1px solid #ccc', padding: 10, height: 200, overflowY: 'auto' }}>
        {messages.map((msg, index) => (
          <div key={index}>{msg}</div>
        ))}
      </div>
      <input
        type="text"
        value={messageInput}
        onChange={(e) => setMessageInput(e.target.value)}
        placeholder="Type a message"
      />
      <button onClick={sendMessage}>Send</button>
    </div>
  );
}
