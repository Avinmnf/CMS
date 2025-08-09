"use client";

import React, { useEffect, useState } from "react";
import AdminLayout from "@/layout/AdminLayout";
import { useAuth } from "@/context/AuthContext";
import {
  FiCheck,
  FiX,
  FiTrash2,
  FiSend,
  FiChevronDown,
  FiChevronUp,
} from "react-icons/fi";
import { parseEnv } from "util";

type Status = "pending" | "approved" | "rejected";

interface Comment {
  id: string;
  fullName: string;
  email: string;
  subject: string;
  body: string;
  parent?: { id: string } | null;
  status: Status;
  contentType: "post" | "product";
  createdAt: string;
  pageSlug: string;
}

interface CommentWithChildren extends Comment {
  children?: CommentWithChildren[];
}

export default function CommentManager() {
  const { user } = useAuth();

  const [allComments, setAllComments] = useState<Comment[]>([]);
  const [currentTab, setCurrentTab] = useState<Status>("pending");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [tempReplies, setTempReplies] = useState<Record<string, string>>({});
  const [openReplyForm, setOpenReplyForm] = useState<Record<string, boolean>>(
    {}
  );
  // New state for collapse/expand replies per comment
  const [collapsedReplies, setCollapsedReplies] = useState<
    Record<string, boolean>
  >({});

  const fetchAllComments = async () => {
    try {
      const res = await fetch("/api/comments/list");
      if (!res.ok) throw new Error("Failed to fetch comments");
      const data: { comments: Comment[] } = await res.json();

      const sorted = data.comments.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      setAllComments(sorted);
    } catch (err) {
      console.error("خطا در دریافت نظرات:", err);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchAllComments().finally(() => setLoading(false));
  }, []);

  const getCurrentList = (): Comment[] =>
    allComments.filter((c) => c.status === currentTab);

  function buildNestedComments(comments: Comment[]): CommentWithChildren[] {
    const map = new Map<string, CommentWithChildren>();
    comments.forEach((c) => map.set(c.id, { ...c, children: [] }));

    const nested: CommentWithChildren[] = [];

    map.forEach((comment) => {
      if (comment.parent?.id && map.has(comment.parent.id)) {
        map.get(comment.parent.id)!.children!.push(comment);
      } else {
        nested.push(comment);
      }
    });

    return nested;
  }

  const updateStatus = async (id: string, newStatus: Status) => {
    try {
      const res = await fetch("/api/comments/update-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });
      if (!res.ok) throw new Error("Failed to update comment status");
      await res.json();

      setAllComments((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c))
      );

      setMessage(newStatus === "approved" ? "نظر تأیید شد." : "نظر رد شد.");
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      console.error(err);
      alert("خطا در تغییر وضعیت نظر");
    }
  };

  const deleteComment = async (id: string) => {
    const confirmed = confirm("آیا از حذف این نظر مطمئن هستید؟");
    if (!confirmed) return;

    try {
      const res = await fetch("/api/comments/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error("Failed to delete comment");

      const removeWithChildren = (
        comments: Comment[],
        removeId: string
      ): Comment[] => {
        let filtered = comments.filter((c) => c.id !== removeId);
        const children = comments.filter((c) => c.parent?.id === removeId);
        for (const child of children) {
          filtered = removeWithChildren(filtered, child.id);
        }
        return filtered;
      };

      setAllComments((prev) => removeWithChildren(prev, id));

      setMessage("نظر حذف شد.");
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      console.error(err);
      alert("خطا در حذف نظر");
    }
  };

  const replyToComment = async (
    parentId: string,
    replyBody: string,
    pageSlug: string
  ) => {
    if (!user) {
      alert("ابتدا وارد شوید تا بتوانید پاسخ دهید.");
      return;
    }

    try {
      const res = await fetch("/api/comments/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parentId,
          body: replyBody,
          fullName: user.name,
          email: user.email,
          subject: "",
          contentType: "post",
          status: "approved",
          pageSlug,
        }),
      });
      if (!res.ok) throw new Error("Failed to reply to comment");

      const { reply } = await res.json();

      setTempReplies((prev) => {
        const updated = { ...prev };
        delete updated[parentId];
        return updated;
      });

      setOpenReplyForm((prev) => ({ ...prev, [parentId]: false }));

      setAllComments((prev) => [...prev, reply]);

      setMessage("پاسخ ثبت شد.");
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      console.error(err);
      alert("خطا در ارسال پاسخ");
    }
  };

  // Toggle replies open/close
  const toggleReplies = (id: string) => {
    setCollapsedReplies((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Limit max indentation level for better UX (max 3)
  const maxIndentLevel = 3;

  function renderNestedComments(
    comments: CommentWithChildren[],
    level = 0
  ): React.ReactNode {
    return comments.map((comment) => {
      const isReplyFormOpen = openReplyForm[comment.id] ?? false;
      const isCollapsed = collapsedReplies[comment.id] ?? false;
      const effectiveLevel = Math.min(level, maxIndentLevel);

      return (
        <div
          key={comment.id}
          className={`bg-white rounded-lg shadow-md p-5 mb-5 transition-shadow hover:shadow-lg border
          ${level === 0 ? "" : "border-l-4 border-blue-400"}`}
          style={{
            marginLeft: effectiveLevel * 20,
            position: "relative",
          }}
        >
          <div className="flex justify-between items-start flex-wrap gap-2">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">
                {comment.fullName}
              </h3>
              <p className="text-sm text-gray-500">{comment.email}</p>
              <div className="mt-1 flex flex-wrap gap-2">
                <span className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded">
                  {comment.contentType === "post" ? "پست" : "محصول"}
                </span>
                <span className="inline-block bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded truncate max-w-xs">
                  موضوع: {comment.subject || "بدون موضوع"}
                </span>
                <span className="inline-block bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded truncate max-w-xs">
                  آدرس صفحه : {comment.pageSlug || "نامشخص"}
                </span>
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              {/* Status badge */}
              <span
                className={`text-xs font-medium px-2 py-1 rounded ${
                  comment.status === "approved"
                    ? "bg-green-100 text-green-800"
                    : comment.status === "pending"
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {comment.status === "approved"
                  ? "تأیید شده"
                  : comment.status === "pending"
                  ? "در انتظار"
                  : "رد شده"}
              </span>
              <span className="text-xs text-gray-400 self-center">
                {new Date(comment.createdAt).toLocaleString("fa-IR")}
              </span>
            </div>
          </div>

          <p className="mt-3 text-gray-700 whitespace-pre-wrap">
            {comment.body}
          </p>

          {/* Actions */}
          <div className="mt-4 flex flex-wrap gap-2">
            {currentTab === "pending" && (
              <>
                <button
                  onClick={() => updateStatus(comment.id, "approved")}
                  className="flex items-center gap-1 bg-green-600 text-white px-4 py-1 rounded hover:bg-green-700 transition"
                  title="تأیید"
                >
                  <FiCheck /> تأیید
                </button>
                <button
                  onClick={() => updateStatus(comment.id, "rejected")}
                  className="flex items-center gap-1 bg-red-600 text-white px-4 py-1 rounded hover:bg-red-700 transition"
                  title="رد"
                >
                  <FiX /> رد
                </button>
              </>
            )}
            <button
              onClick={() => {
                if (currentTab === "approved") {
                  setOpenReplyForm((prev) => ({
                    ...prev,
                    [comment.id]: !prev[comment.id],
                  }));
                } else {
                  deleteComment(comment.id);
                }
              }}
              className={`flex items-center gap-1 px-4 py-1 rounded text-white transition ${
                currentTab === "approved"
                  ? "bg-blue-600 hover:bg-blue-700"
                  : "bg-gray-600 hover:bg-gray-700"
              }`}
              title={currentTab === "approved" ? "پاسخ دادن" : "حذف"}
            >
              {currentTab === "approved" ? <FiSend /> : <FiTrash2 />}{" "}
              {currentTab === "approved"
                ? isReplyFormOpen
                  ? "بستن پاسخ"
                  : "پاسخ دادن"
                : "حذف"}
            </button>
          </div>

          {/* Reply form */}
          {currentTab === "approved" && isReplyFormOpen && (
            <div className="mt-4">
              <textarea
                placeholder="پاسخ به این نظر..."
                className="w-full border border-gray-300 rounded p-3 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                rows={3}
                value={tempReplies[comment.id] ?? ""}
                onChange={(e) =>
                  setTempReplies((prev) => ({
                    ...prev,
                    [comment.id]: e.target.value,
                  }))
                }
              />
              <div className="mt-2 flex justify-end">
                <button
                  onClick={() => {
                    const replyText = tempReplies[comment.id] ?? "";
                    if (replyText.trim() === "")
                      return alert("پاسخ نمی‌تواند خالی باشد.");
                    replyToComment(comment.id, replyText, comment.pageSlug);
                  }}
                  className="bg-blue-600 text-white px-5 py-2 rounded hover:bg-blue-700 transition flex items-center gap-2"
                >
                  ارسال پاسخ <FiSend />
                </button>
              </div>
            </div>
          )}

          {/* Collapse/Expand Replies Button */}
          {comment.children && comment.children.length > 0 && (
            <div className="mt-4">
              <button
                onClick={() => toggleReplies(comment.id)}
                className="flex items-center gap-1 text-blue-600 hover:underline"
                aria-expanded={!isCollapsed}
                aria-controls={`replies-${comment.id}`}
              >
                {isCollapsed ? (
                  <>
                    <FiChevronDown /> نمایش پاسخ‌ها ({comment.children.length})
                  </>
                ) : (
                  <>
                    <FiChevronUp /> پنهان کردن پاسخ‌ها (
                    {comment.children.length})
                  </>
                )}
              </button>
            </div>
          )}

          {/* Recursive children, conditionally rendered */}
          {comment.children && comment.children.length > 0 && !isCollapsed && (
            <div
              id={`replies-${comment.id}`}
              className="mt-6 border-l-2 border-blue-300 pl-4 max-w-full overflow-x-auto"
            >
              {renderNestedComments(comment.children, level + 1)}
            </div>
          )}
        </div>
      );
    });
  }

  const nestedComments = buildNestedComments(getCurrentList());

  return (
    <AdminLayout>
      <div className="mx-auto px-4 space-y-8">
        <h2 className="text-3xl font-extrabold text-gray-900">مدیریت نظرات</h2>

        {/* Tabs */}
        <div className="flex gap-4 border-b border-gray-200 pb-2">
          {(["pending", "approved", "rejected"] as Status[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setCurrentTab(tab)}
              className={`relative px-5 py-2 font-semibold text-lg transition ${
                currentTab === tab
                  ? "text-blue-700 border-b-4 border-blue-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab === "pending"
                ? "در انتظار تأیید"
                : tab === "approved"
                ? "تأیید شده"
                : "رد شده"}
            </button>
          ))}
        </div>

        {/* Message */}
        {message && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-6 py-3 rounded-md shadow-md animate-fadeIn">
            {message}
          </div>
        )}

        {/* Comments List */}
        {loading ? (
          <p className="text-center text-gray-500 text-lg">
            در حال بارگذاری...
          </p>
        ) : nestedComments.length === 0 ? (
          <p className="text-center text-gray-500 text-lg">
            هیچ نظری یافت نشد.
          </p>
        ) : (
          <div className="space-y-6">
            {renderNestedComments(nestedComments)}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
