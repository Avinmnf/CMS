// utils/socket.ts
import { io } from "socket.io-client";

export const createSocket = (token: string) => {
  return io(process.env.NEXT_PUBLIC_CHAT_HTTP_BASE || "http://localhost:3004", {
    auth: { token },
    transports: ["websocket" , "polling"],
});
};