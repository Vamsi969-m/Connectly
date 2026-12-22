import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Socket } from "socket.io-client";
import { connectSocket, disconnectSocket } from "../socket/socket";
import { useAuth } from "./AuthContext";

interface SocketContextType {
  socket: Socket | null;
  connected: boolean;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  connected: false,
});

export const SocketProvider = ({ children }: { children: ReactNode }) => {
  const { token, isAuthenticated } = useAuth();
  const [socketState, setSocketState] = useState<{
    token: string | null;
    socket: Socket | null;
    connected: boolean;
  }>({
    token: null,
    socket: null,
    connected: false,
  });

  useEffect(() => {
    if (!token || !isAuthenticated) {
      disconnectSocket();
      return;
    }

    const currentSocket = connectSocket(token);

    const handleConnect = () => {
      setSocketState({
        token,
        socket: currentSocket,
        connected: true,
      });
    };

    const handleDisconnect = () => {
      setSocketState((prev) =>
        prev.token === token ? { ...prev, connected: false } : prev
      );
    };

    currentSocket.on("connect", handleConnect);
    currentSocket.on("disconnect", handleDisconnect);

    if (currentSocket.connected) {
      handleConnect();
    } else {
      // Attach socket reference asynchronously via microtask so consumers can subscribe
      queueMicrotask(() => {
        setSocketState({
          token,
          socket: currentSocket,
          connected: currentSocket.connected,
        });
      });
    }

    return () => {
      currentSocket.off("connect", handleConnect);
      currentSocket.off("disconnect", handleDisconnect);
      disconnectSocket();
    };
  }, [token, isAuthenticated]);

  const activeSocket =
    token && isAuthenticated && socketState.token === token
      ? socketState.socket
      : null;
  const activeConnected =
    token && isAuthenticated && socketState.token === token
      ? socketState.connected
      : false;

  return (
    <SocketContext.Provider
      value={{ socket: activeSocket, connected: activeConnected }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
