'use client';

import React, { useEffect, useState } from 'react';
import { GraphQLClient, gql } from 'graphql-request';
import AdminLayout from '@/layout/AdminLayout';

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL as string;

const graphql = new GraphQLClient(GRAPHQL_URL, {
  credentials: 'include',
});

type Status = 'pending' | 'approved' | 'rejected';

interface RelatedContent {
  id: string;
  slug: string;
  title: string;
}

interface Comment {
  id: string;
  fullName: string;
  email: string;
  subject: string;
  body: string;
  status: Status;
  createdAt: string;
  contentType: 'post' | 'product';
  post?: RelatedContent;
  product?: RelatedContent;
}

const GET_COMMENTS_BY_STATUS = gql`
  query GetComments($status: String!) {
    comments(
      where: { status: { equals: $status } }
      orderBy: { createdAt: desc }
    ) {
      id
      fullName
      email
      subject
      body
      status
      createdAt
      contentType
      post {
        id
        slug
        title
      }
      product {
        id
        slug
        title
      }
    }
  }
`;

const UPDATE_COMMENT_STATUS = gql`
  mutation UpdateComment($id: ID!, $status: String!) {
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
      alert('خطا در به‌روزرسانی وضعیت نظر');
    }
  };

  const deleteComment = async (id: string) => {
    const confirmed = confirm('آیا مطمئن هستید که می‌خواهید این نظر را حذف کنید؟');
    if (!confirmed) return;

    try {
      await graphql.request(DELETE_COMMENT, { id });

      if (currentTab === 'pending') {
        setPendingComments(prev => prev.filter(c => c.id !== id));
      } else if (currentTab === 'approved') {
        setApprovedComments(prev => prev.filter(c => c.id !== id));
      } else {
        setRejectedComments(prev => prev.filter(c => c.id !== id));
      }

      setMessage('نظر با موفقیت حذف شد.');
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      console.error(err);
      alert('خطا در حذف نظر');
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

  const getCurrentList = () => {
    if (currentTab === 'pending') return pendingComments;
    if (currentTab === 'approved') return approvedComments;
    return rejectedComments;
  };

  return (
    <AdminLayout>
      <div className="space-y-4">
        <h2 className="text-xl font-bold">مدیریت نظرات</h2>

        {/* تب‌ها */}
        <div className="flex gap-4 mb-4">
          {(['pending', 'approved', 'rejected'] as Status[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setCurrentTab(tab)}
              className={`px-4 py-2 rounded ${
                currentTab === tab
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 hover:bg-gray-300'
              }`}
            >
              {tab === 'pending'
                ? 'در انتظار تأیید'
                : tab === 'approved'
                ? 'تأیید شده'
                : 'رد شده'}
            </button>
          ))}
        </div>

        {/* پیام موفقیت */}
        {message && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded">
            {message}
          </div>
        )}

        {/* نظرات */}
        {loading ? (
          <p>در حال بارگذاری...</p>
        ) : getCurrentList().length === 0 ? (
          <p>هیچ نظری در این بخش وجود ندارد.</p>
        ) : (
          getCurrentList().map((comment) => {
            const related =
              comment.contentType === 'post' ? comment.post : comment.product;

            return (
              <div key={comment.id} className="border p-4 rounded-md shadow">
                <p><strong>نام:</strong> {comment.fullName}</p>
                <p><strong>ایمیل:</strong> {comment.email}</p>
                <p><strong>موضوع:</strong> {comment.subject}</p>
                <p><strong>متن نظر:</strong> {comment.body}</p>

                {related && (
                  <p className="mt-2 text-sm text-blue-700">
                    مربوط به: <strong>{related.title}</strong> (slug: <code>{related.slug}</code>)
                  </p>
                )}

                <p className="text-xs text-gray-500 mt-1">
                  ارسال شده در: {new Date(comment.createdAt).toLocaleString('fa-IR')}
                </p>

                <div className="mt-3 flex gap-2 flex-wrap">
                  {currentTab === 'pending' && (
                    <>
                      <button
                        onClick={() => updateStatus(comment.id, 'approved')}
                        className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
                      >
                        تأیید
                      </button>
                      <button
                        onClick={() => updateStatus(comment.id, 'rejected')}
                        className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700"
                      >
                        رد
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => deleteComment(comment.id)}
                    className="px-3 py-1 bg-gray-600 text-white rounded hover:bg-gray-700"
                  >
                    حذف
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </AdminLayout>
  );
}
