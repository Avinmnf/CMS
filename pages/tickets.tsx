"use client";

import { useState, useEffect } from "react";
import AdminLayout from "@/layout/AdminLayout";
import { useAuth } from "@/context/AuthContext";

interface Reply {
  id: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    role?: { id: string; name: string };
  };
}

interface Ticket {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  createdAt: string;
  user: { id: string; name: string; email: string; role: string };
  assignedRole?: { id: string; name: string };
  replies: Reply[];
}

const CmsTicketsPage = () => {
  const statusMap: Record<string, string> = {
    open: "باز",
    in_progress: "در حال بررسی",
    closed: "بسته",
    pending: "در انتظار",
    resolved: "حل شده",
  };
  const priorityMap: Record<string, string> = {
    low: "کم",
    medium: "متوسط",
    high: "زیاد",
  };
  const { user } = useAuth(); // ✅ get current admin
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [sending, setSending] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<
    "all" | "low" | "medium" | "high"
  >("all");
  const [newStatus, setNewStatus] = useState<string>("");

  // Fetch tickets
  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/tickets/tickets");
      const data = await res.json();
      setTickets(data.tickets || []);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch tickets");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !user) {
      alert("ابتدا وارد شوید تا پاسخ بدهید.");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/tickets/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId: selectedTicket.id,
          content: replyContent,
          userId: user.id, // logged-in admin id
        }),
      });

      if (!res.ok) throw new Error("Failed to send reply");
      const data = await res.json();

      const replyWithUser: Reply = {
        ...data.reply,
        user: {
          id: user.id,
          name: user.name,
          role: user.role,
          email: user.email,
        },
      };

      setTickets((prev) =>
        prev.map((t) =>
          t.id === selectedTicket.id
            ? { ...t, replies: [...t.replies, replyWithUser] }
            : t
        )
      );
      setSelectedTicket((prev) =>
        prev ? { ...prev, replies: [...prev.replies, replyWithUser] } : prev
      );
      setReplyContent("");
    } catch (err) {
      console.error(err);
      alert("خطا در ارسال پاسخ");
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async () => {
    if (!selectedTicket) return;
    setStatusUpdating(true);
    try {
      const res = await fetch("/api/tickets/status", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId: selectedTicket.id,
          status: newStatus,
        }),
      });

      if (!res.ok) throw new Error("Failed to update status");

      setTickets((prev) =>
        prev.map((t) =>
          t.id === selectedTicket.id ? { ...t, status: newStatus } : t
        )
      );
      setSelectedTicket((prev) =>
        prev ? { ...prev, status: newStatus } : prev
      );
      alert("وضعیت با موفقیت به‌روزرسانی شد");
    } catch (err) {
      console.error(err);
      alert("خطا در تغییر وضعیت");
    } finally {
      setStatusUpdating(false);
    }
  };

  // Filter tickets based on priority
  const filteredTickets =
    priorityFilter === "all"
      ? tickets
      : tickets.filter((t) => t.priority === priorityFilter);

  return (
    <AdminLayout>
      <div className="p-6">
        <h1 className="text-xl font-semibold mb-4">مدیریت تیکت‌ها</h1>

        {/* Priority Filter */}
        <div className="flex gap-2 mb-4">
          {["all", "low", "medium", "high"].map((p) => (
            <button
              key={p}
              onClick={() => setPriorityFilter(p as any)}
              className={`px-3 py-1 rounded ${
                priorityFilter === p
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200 text-gray-700"
              }`}
            >
              {p === "all"
                ? "همه"
                : p === "low"
                ? "کم"
                : p === "medium"
                ? "متوسط"
                : "زیاد"}
            </button>
          ))}
        </div>

        {loading && <p>در حال بارگذاری...</p>}
        {error && <p className="text-red-500">{error}</p>}

        {/* Tickets Table */}
        <table className="w-full border-collapse border border-gray-200 mb-6">
          <thead>
            <tr className="bg-gray-100">
              <th className="border p-2">عنوان</th>
              <th className="border p-2">کاربر</th>
              <th className="border p-2">ایمیل کاربر</th>
              <th className="border p-2">وضعیت</th>
              <th className="border p-2">اولویت</th>
              <th className="border p-2">تاریخ ایجاد</th>
            </tr>
          </thead>
          <tbody>
            {filteredTickets.map((ticket) => (
              <tr
                key={ticket.id}
                className="cursor-pointer hover:bg-gray-50"
                onClick={() => {
                  setSelectedTicket(ticket);
                  setNewStatus(ticket.status); // initialize status
                }}
              >
                <td className="border p-2">{ticket.title}</td>
                <td className="border p-2">{ticket.user.name}</td>
                <td className="border p-2">{ticket.user.email}</td>
                <td className="border p-2">
                  {statusMap[ticket.status] || ticket.status}
                </td>
                <td className="border p-2">
                  {priorityMap[ticket.priority] || ticket.priority}
                </td>
                <td className="border p-2">
                  {new Date(ticket.createdAt).toLocaleDateString("fa-IR")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Modal for Ticket Details */}
        {selectedTicket && (
          <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
            <div className="bg-white w-[50%]  p-10 rounded-xl shadow-lg relative">
              <button
                onClick={() => setSelectedTicket(null)}
                className="absolute top-3 right-3 text-xl font-bold text-gray-500 hover:text-red-500"
              >
                &times;
              </button>

              <div className="bg-gray-50 p-6 rounded-2xl">
                <h2 className="text-lg font-semibold mb-2">
                  {selectedTicket.title}
                </h2>
                <p className="mb-4">{selectedTicket.description}</p>
              </div>

              <div className="w-full h-1 bg-gray-200 my-6"></div>
              <div className="flex items-center justify-between mb-2">
                <label className="font-medium">پاسخ‌ ها</label>
                {/* Status Change */}
                <div className="">
                  <label className="font-medium">وضعیت:</label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="border-b px-2 py-1 bg-gray-100 rounded-md"
                  >
                    <option value="open">باز</option>
                    <option value="in_progress">در حال پیگیری</option>
                    <option value="closed">بسته شده</option>
                  </select>
                  <button
                    onClick={handleStatusChange}
                    disabled={statusUpdating}
                    className="bg-green-100 text-gray-700 px-3 py-1 rounded hover:bg-green-700 mr-2"
                  >
                    {statusUpdating ? "در حال بروزرسانی..." : "تغییر"}
                  </button>
                </div>
              </div>
              <div className="max-h-64 overflow-y-auto mb-4 space-y-2">
                {selectedTicket.replies.map((r) => (
                  <div key={r.id} className="border p-2 rounded bg-gray-50">
                    <p>{r.content}</p>
                    <span className="text-xs text-gray-400">
                      {r.user?.name} | {r.user?.email}
                      {r.user?.role ? ` (${r.user.role.name})` : ""} |{" "}
                      {new Date(r.createdAt).toLocaleDateString("fa-IR")}
                    </span>
                  </div>
                ))}

                {selectedTicket.replies.length === 0 && (
                  <p>هیچ پاسخی وجود ندارد.</p>
                )}
              </div>

              <form onSubmit={handleReplySubmit} className="flex gap-2">
                <input
                  type="text"
                  placeholder="متن پاسخ..."
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  className="border p-2 rounded w-full"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="bg-blue-900 text-white p-2 rounded hover:bg-blue-800"
                >
                  {sending ? "در حال ارسال..." : "ارسال"}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default CmsTicketsPage;
