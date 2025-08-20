import { useEffect, useState } from "react";
import { useSocket } from "@/context/SocketContext";

type User = {
  id: string;
  name: string;
  email: string;
};

type Props = {
  onRoomCreated: (roomId: string) => void;
};

export default function CreateChatRoom({ onRoomCreated }: Props) {
  const { token } = useSocket();
  const [users, setUsers] = useState<User[]>([]);
  const [name, setName] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_CHAT_HTTP_BASE}/users` || "http://localhost:3004/users", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          const text = await res.text();
          console.error("User fetch failed:", res.status, text);
          return;
        }

        const data = await res.json();
        setUsers(data.users);
      } catch (err) {
        console.error("Failed to load users", err);
      }
    };

    loadUsers();
  }, [token]);

  const toggleUser = (id: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((uid) => uid !== id) : [...prev, id]
    );
  };

  const createRoom = async () => {
    if (!name || selectedUserIds.length === 0) return;

    setLoading(true);

    try {
      const payload = {
        name,
        participantIds: selectedUserIds,
      };

      const res = await fetch(`${process.env.NEXT_PUBLIC_CHAT_HTTP_BASE}/chatroom` || "http://localhost:3004/chatroom", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Failed to create room", data);
        return;
      }

      if (data.id) {
        onRoomCreated(data.id);
      }
    } catch (err) {
      console.error("Error creating chat room:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 border rounded shadow max-w-xl mx-auto">
      <h2 className="text-xl font-semibold mb-4">ایجاد چت روم جدید</h2>

      <input
        type="text"
        className="w-full border p-2 rounded mb-4"
        placeholder="نام چت روم"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <div className="mb-4">
        <p className="mb-2 font-medium">کاربران:</p>
        <div className="space-y-2 max-h-40 overflow-y-auto border rounded p-2">
          {users.map((user) => (
            <label key={user.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={selectedUserIds.includes(user.id)}
                onChange={() => toggleUser(user.id)}
              />
              <span>
                {user.name} ({user.email})
              </span>
            </label>
          ))}
        </div>
      </div>

      <button
        onClick={createRoom}
        disabled={loading}
        className="bg-violet-800 text-white px-4 py-2 rounded hover:bg-violet-700"
      >
        {loading ? "در حال ایجاد..." : "ایجاد چت روم"}
      </button>
    </div>
  );
}
