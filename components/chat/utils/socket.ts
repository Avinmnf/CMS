// utils/socket.ts
import { io } from "socket.io-client";

export const createSocket = (token: string) => {
  return io("http://localhost:3004", {
    auth: { token },
    transports: ["websocket" , "polling"],
});
};