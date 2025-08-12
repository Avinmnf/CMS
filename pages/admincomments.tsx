'use client';

import React, { useEffect, useState } from 'react';
import { GraphQLClient, gql } from 'graphql-request';
import AdminLayout from '@/layout/AdminLayout';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL as string;

const graphql = new GraphQLClient(GRAPHQL_URL, {
  credentials: 'include',
});

type Status = 'pending' | 'approved' | 'rejected';

interface Comment {
  id: string;
  fullName: string;
  email: string;
  subject: string;
  body: string;
  reply?: string | null;
  status: Status;
  contentType: 'post' | 'product';
  createdAt: string;
}

const GET_COMMENTS_BY_STATUS = gql`
  query GetCommentsByStatus($status: String!) {
    comments(where: { status: { equals: $status } }) {
      id
      fullName
      email
      subject
      body
      reply
      status
      contentType
      createdAt
    }
  }
`;

const UPDATE_COMMENT_STATUS = gql`
  mutation UpdateCommentStatus($id: ID!, $status: String!) {
    updateComment(where: { id: $id }, data: { status: $status }) {
      id
      status
    }
  }
`;

const DELETE_COMMENT = gql`
  mutation DeleteComment($id: ID!) {
    deleteComment(where: { id: $id }) {
      id
    }
  }
`;

const REPLY_TO_COMMENT = gql`
  mutation ReplyToComment($id: ID!, $reply: String!) {
    updateComment(where: { id: $id }, data: { reply: $reply }) {
      id
      reply
    }
  }
`;

export default function CommentManager() {
  const [pendingComments, setPendingComments] = useState<Comment[]>([]);
  const [approvedComments, setApprovedComments] = useState<Comment[]>([]);
  const [rejectedComments, setRejectedComments] = useState<Comment[]>([]);
  const [currentTab, setCurrentTab] = useState<Status>('pending');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const fetchComments = async (status: Status) => {
    try {
      const data = await graphql.request<{ comments: Comment[] }>(
        GET_COMMENTS_BY_STATUS,
        { status }
      );

      const sorted = data.comments.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      if (status === 'pending') setPendingComments(sorted);
      if (status === 'approved') setApprovedComments(sorted);
      if (status === 'rejected') setRejectedComments(sorted);
    } catch (err) {
      console.error('خطا در دریافت نظرات:', err);
    }
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchComments('pending'),
      fetchComments('approved'),
      fetchComments('rejected'),
    ]).finally(() => setLoading(false));
  }, []);

  const updateStatus = async (id: string, newStatus: Status) => {
    try {
      await graphql.request(UPDATE_COMMENT_STATUS, { id, status: newStatus });

      setPendingComments((prev) => {
        const updated = prev.find((c) => c.id === id);
        if (!updated) return prev;
        const newComment = { ...updated, status: newStatus };
        if (newStatus === 'approved') setApprovedComments((prev) => [newComment, ...prev]);
        if (newStatus === 'rejected') setRejectedComments((prev) => [newComment, ...prev]);
        return prev.filter((c) => c.id !== id);
      });

      setMessage(newStatus === 'approved' ? 'نظر تأیید شد.' : 'نظر رد شد.');
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      console.error(err);
      alert('خطا در تغییر وضعیت نظر');
    }
  };

  const deleteComment = async (id: string) => {
    const confirmed = confirm('آیا از حذف این نظر مطمئن هستید؟');
    if (!confirmed) return;

    try {
      await graphql.request(DELETE_COMMENT, { id });

      const updateList = (list: Comment[]) => list.filter((c) => c.id !== id);
      if (currentTab === 'pending') setPendingComments(updateList);
      if (currentTab === 'approved') setApprovedComments(updateList);
      if (currentTab === 'rejected') setRejectedComments(updateList);

      setMessage('نظر حذف شد.');
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      console.error(err);
      alert('خطا در حذف نظر');
    }
  };

 const replyToComment = async (id: string, reply: string) => {
  try {
    await graphql.request(REPLY_TO_COMMENT, { id, reply });

    // پاک کردن مقدار موقتی پس از موفقیت
    setTempReplies((prev) => {
      const updated = { ...prev };
      delete updated[id];
      return updated;
    });

    // اگر خواستی، می‌تونی لیست approved رو هم آپدیت کنی:
    setApprovedComments((prev) =>
      prev.map((c) => (c.id === id ? { ...c, reply } : c))
    );

    setMessage('پاسخ ثبت شد.');
    setTimeout(() => setMessage(null), 3000);
  } catch (err) {
    console.error(err);
    alert('خطا در ارسال پاسخ');
  }
};


  const getCurrentList = (): Comment[] => {
    if (currentTab === 'pending') return pendingComments;
    if (currentTab === 'approved') return approvedComments;
    return rejectedComments;
  };
  const [tempReplies, setTempReplies] = useState<Record<string, string>>({});


  return (
    <AdminLayout>
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">مدیریت نظرات</h2>

        {/* تب‌ها */}
        <div className="flex gap-3">
          {(['pending', 'approved', 'rejected'] as Status[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setCurrentTab(tab)}
              className={`px-4 py-2 rounded-md font-medium transition ${
                currentTab === tab
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 hover:bg-gray-200'
              }`}
            >
              {tab === 'pending' ? 'در انتظار تأیید' : tab === 'approved' ? 'تأیید شده' : 'رد شده'}
            </button>
          ))}
        </div>

        {message && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded-md">
            {message}
          </div>
        )}

        {/* لیست کامنت‌ها */}
        {loading ? (
          <p>در حال بارگذاری...</p>
        ) : getCurrentList().length === 0 ? (
          <p>هیچ نظری یافت نشد.</p>
        ) : (
          getCurrentList().map((comment) => (
            <div key={comment.id} className="border p-4 rounded-md space-y-2 shadow">
              <p><strong>نام:</strong> {comment.fullName}</p>
              <p><strong>ایمیل:</strong> {comment.email}</p>
              <p><strong>مربوط به:</strong> {comment.contentType === 'post' ? 'پست' : 'محصول'} -</p>
              <p><strong>موضوع:</strong> {comment.subject}</p>
              <p><strong>متن:</strong> {comment.body}</p>
              {comment.reply && <p className="text-green-700"><strong>پاسخ مدیر:</strong> {comment.reply}</p>}
              <p className="text-sm text-gray-500">تاریخ ارسال: {new Date(comment.createdAt).toLocaleString('fa-IR')}</p>

              <div className="flex flex-wrap gap-2 mt-2">
                {currentTab === 'pending' && (
                  <>
                    <button
                      onClick={() => updateStatus(comment.id, 'approved')}
                      className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                    >
                      تأیید
                    </button>
                    <button
                      onClick={() => updateStatus(comment.id, 'rejected')}
                      className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700"
                    >
                      رد
                    </button>
                  </>
                )}
                <button
                  onClick={() => deleteComment(comment.id)}
                  className="bg-gray-600 text-white px-3 py-1 rounded hover:bg-gray-700"
                >
                  حذف
                </button>
              </div>

              {/* فرم پاسخ */}
              {currentTab === 'approved' && (
                <div className="mt-4 space-y-2">
                  <textarea
                    placeholder="پاسخ به این نظر..."
                    className="w-full border p-2 rounded"
                    value={tempReplies[comment.id] ?? ''}
                    onChange={(e) => {
                      setTempReplies((prev) => ({
                        ...prev,
                        [comment.id]: e.target.value,
                      }));
                    }}
                  />
                  <button
                    onClick={() => {
                      const replyText = tempReplies[comment.id] ?? '';
                      if (replyText.trim() === '') return alert('پاسخ نمی‌تواند خالی باشد.');
                      replyToComment(comment.id, replyText);
                    }}
                    className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
                  >
                    ثبت پاسخ
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </AdminLayout>
  );
}
