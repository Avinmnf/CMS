import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { io, Socket } from "socket.io-client";

interface SocketContextProps {
  socket: Socket | null;
  token: string;
  currentUserId: string;
}

const SocketContext = createContext<SocketContextProps | undefined>(undefined);

type Props = {
  children: ReactNode;
  token: string;
  currentUserId: string;
};

export const SocketProvider = ({ children, token, currentUserId }: Props) => {
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    if (!token) return;

    const s = io(process.env.NEXT_PUBLIC_CHAT_HTTP_BASE || "http://localhost:3004", {
      auth: { token },
      transports: ["websocket"],
    });

    s.on("connect_error", (err) => {
      console.error("Socket connection error:", err.message);
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [token]);

  return (
    <SocketContext.Provider value={{ socket, token, currentUserId }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) throw new Error("useSocket must be used within SocketProvider");
  return context;
};
