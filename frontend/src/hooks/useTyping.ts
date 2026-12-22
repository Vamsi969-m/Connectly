import { useEffect, useState } from "react";
import { useSocket } from "../context/SocketContext";

interface TypingUser {
  userId: string;
  name: string;
  conversationId: string;
}

export const useTyping = (conversationId: string) => {
  const { socket } = useSocket();

  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);

  useEffect(() => {
    if (!socket || !conversationId) return;

    const handleTyping = (data: TypingUser) => {
      if (data.conversationId !== conversationId) return;

      setTypingUsers((previous) => {
        if (previous.some((user) => user.userId === data.userId)) {
          return previous;
        }

        return [...previous, data];
      });
    };

    const handleStoppedTyping = (data: {
      userId: string;
      conversationId: string;
    }) => {
      if (data.conversationId !== conversationId) return;

      setTypingUsers((previous) =>
        previous.filter((user) => user.userId !== data.userId)
      );
    };

    socket.on("user_typing", handleTyping);
    socket.on("user_stopped_typing", handleStoppedTyping);

    return () => {
      socket.off("user_typing", handleTyping);
      socket.off("user_stopped_typing", handleStoppedTyping);
    };
  }, [socket, conversationId]);

  return typingUsers;
};