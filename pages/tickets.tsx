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
  const statusMap: Record<string, { label: string; color: string }> = {
    open: { label: "باز", color: "bg-red-100 text-red-700" },
    in_progress: { label: "در حال بررسی", color: "bg-blue-100 text-blue-700" },
    closed: { label: "بسته", color: "bg-gray-100 text-gray-700" },
  };

  const priorityMap: Record<string, { label: string; color: string }> = {
    low: { label: "کم", color: "bg-gray-100 text-gray-700" },
    medium: { label: "متوسط", color: "bg-orange-100 text-orange-700" },
    high: { label: "زیاد", color: "bg-red-100 text-red-700" },
  };

  const { user } = useAuth();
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

    if (!replyContent.trim()) {
      alert("لطفا متن پاسخ را وارد کنید.");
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
          userId: user.id,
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
    } catch (err) {
      console.error(err);
      alert("خطا در تغییر وضعیت");
    } finally {
      setStatusUpdating(false);
    }
  };

  const filteredTickets =
    priorityFilter === "all"
      ? tickets
      : tickets.filter((t) => t.priority === priorityFilter);

  return (
    <AdminLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">مدیریت تیکت‌ها</h1>
            <p className="text-gray-600 mt-1">مدیریت و پیگیری تیکت‌های کاربران</p>
          </div>
          <div className="text-sm text-gray-500">
            {tickets.length} تیکت
          </div>
        </div>

        {/* Priority Filter */}
        <div className="flex gap-2 mb-6">
          {[
            { key: "all", label: "همه" },
            { key: "high", label: "اولویت زیاد" },
            { key: "medium", label: "اولویت متوسط" },
            { key: "low", label: "اولویت کم" },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setPriorityFilter(key as any)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                priorityFilter === key
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white text-gray-700 border border-gray-300 hover:border-gray-400"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading && (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        )}
        
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* Tickets Table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-right py-4 px-6 text-sm font-semibold text-gray-700">عنوان</th>
                  <th className="text-right py-4 px-6 text-sm font-semibold text-gray-700">کاربر</th>
                  <th className="text-right py-4 px-6 text-sm font-semibold text-gray-700">وضعیت</th>
                  <th className="text-right py-4 px-6 text-sm font-semibold text-gray-700">اولویت</th>
                  <th className="text-right py-4 px-6 text-sm font-semibold text-gray-700">تاریخ ایجاد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredTickets.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className="hover:bg-gray-50 transition-colors cursor-pointer group"
                    onClick={() => {
                      setSelectedTicket(ticket);
                      setNewStatus(ticket.status);
                    }}
                  >
                    <td className="py-4 px-6">
                      <div className="flex items-center justify-between">
                        <div className="text-right">
                          <div className="font-medium text-gray-900 group-hover:text-blue-600 transition-colors">
                            {ticket.title}
                          </div>
                          <div className="text-sm text-gray-500 mt-1 line-clamp-1">
                            {ticket.description}
                          </div>
                        </div>
                        {ticket.replies.length > 0 && (
                          <div className="flex items-center text-sm text-gray-500">
                            <span className="ml-1">{ticket.replies.length}</span>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                            </svg>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="text-right">
                        <div className="font-medium text-gray-900">
                          {ticket.user?.name || "—"}
                        </div>
                        <div className="text-sm text-gray-500">
                          {ticket.user?.email || "—"}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusMap[ticket.status]?.color || "bg-gray-100 text-gray-700"}`}>
                        {statusMap[ticket.status]?.label || ticket.status}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${priorityMap[ticket.priority]?.color || "bg-gray-100 text-gray-700"}`}>
                        {priorityMap[ticket.priority]?.label || ticket.priority}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-500">
                      {new Date(ticket.createdAt).toLocaleDateString("fa-IR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredTickets.length === 0 && !loading && (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">تیکتی یافت نشد</h3>
              <p className="mt-1 text-sm text-gray-500">
                {priorityFilter === "all" ? "هنوز هیچ تیکتی ایجاد نشده است." : "تیکتی با این اولویت وجود ندارد."}
              </p>
            </div>
          )}
        </div>

        {/* Modal for Ticket Details */}
        {selectedTicket && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white w-full max-w-4xl rounded-2xl shadow-xl flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <div className="flex items-center space-x-3 space-x-reverse">
                  <button
                    onClick={() => setSelectedTicket(null)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">
                      {selectedTicket.title}
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                      توسط {selectedTicket.user?.name} • {new Date(selectedTicket.createdAt).toLocaleDateString("fa-IR")}
                    </p>
                  </div>
                </div>
                
                {/* Status Change */}
                <div className="flex items-center space-x-2 space-x-reverse">
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {Object.entries(statusMap).map(([value, { label }]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                  <button
                    onClick={handleStatusChange}
                    disabled={statusUpdating || newStatus === selectedTicket.status}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      statusUpdating || newStatus === selectedTicket.status
                        ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                        : "bg-blue-600 text-white hover:bg-blue-700"
                    }`}
                  >
                    {statusUpdating ? "..." : "تغییر وضعیت"}
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto">
                <div className="p-6">
                  {/* Ticket Description */}
                  <div className="bg-gray-50 rounded-xl p-4 mb-6">
                    <h3 className="font-medium text-gray-900 mb-2">شرح تیکت</h3>
                    <p className="text-gray-700 leading-relaxed">{selectedTicket.description}</p>
                  </div>

                  {/* Replies */}
                  <div className="space-y-4">
                    <h3 className="font-medium text-gray-900 mb-4">پاسخ‌ها ({selectedTicket.replies.length})</h3>
                    
                    {selectedTicket.replies.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                        <p className="mt-2">هنوز پاسخی ارسال نشده است</p>
                      </div>
                    ) : (
                      selectedTicket.replies.map((reply) => (
                        <div key={reply.id} className="flex space-x-3 space-x-reverse">
                          <div className="flex-shrink-0">
                            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                              <span className="text-blue-600 text-sm font-medium">
                                {reply.user?.name?.charAt(0) || "U"}
                              </span>
                            </div>
                          </div>
                          <div className="flex-1 bg-white border border-gray-200 rounded-xl p-4">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center space-x-2 space-x-reverse text-sm">
                                <span className="font-medium text-gray-900">{reply.user?.name}</span>
                                {reply.user?.role && (
                                  <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs">
                                    {reply.user.role.name}
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-gray-500">
                                {new Date(reply.createdAt).toLocaleDateString("fa-IR")}
                              </span>
                            </div>
                            <p className="text-gray-700 text-sm leading-relaxed">{reply.content}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Reply Form */}
              <div className="border-t border-gray-200 p-6">
                <form onSubmit={handleReplySubmit} className="flex gap-3">
                  <input
                    type="text"
                    placeholder="پاسخ خود را بنویسید..."
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    className="flex-1 border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyContent.trim()}
                    className={`px-6 py-3 rounded-xl text-sm font-medium transition-all ${
                      sending || !replyContent.trim()
                        ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                        : "bg-blue-600 text-white hover:bg-blue-700"
                    }`}
                  >
                    {sending ? "در حال ارسال..." : "ارسال پاسخ"}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default CmsTicketsPage;