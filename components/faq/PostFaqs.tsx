"use client";

import React, { useEffect, useState } from "react";

type Faq = {
  id?: string;
  question: string;
  answer: string;
};

export default function PostFaqs({
  postId,
  editable = false,
}: {
  postId: string;
  editable?: boolean;
}) {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch post including FAQs
  const fetchFaqs = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/posts`);
      const data = await res.json();
      const post = data.find((p: any) => p.id === postId);
      setFaqs(post?.faqs || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFaqs();
  }, [postId]);

  // Add new empty FAQ
  const addFaq = () => {
    setFaqs([...faqs, { question: "", answer: "" }]);
  };

  // Update FAQ locally
  const updateFaq = (index: number, key: "question" | "answer", value: string) => {
    const newFaqs = [...faqs];
    newFaqs[index][key] = value;
    setFaqs(newFaqs);
  };

  // Remove FAQ locally
  const removeFaq = (index: number) => {
    const newFaqs = [...faqs];
    newFaqs.splice(index, 1);
    setFaqs(newFaqs);
  };

  // Save FAQs to backend (POST/PUT post)
  const saveFaqs = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/posts`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: postId, faqs }),
      });
      const data = await res.json();
      if (!data.success) throw new Error("Failed to save FAQs");
      alert("FAQs saved!");
      fetchFaqs();
    } catch (err) {
      console.error(err);
      alert("Error saving FAQs");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <p>Loading FAQs...</p>;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold">FAQs</h2>

      {faqs.map((faq, index) => (
        <div key={index} className="border p-3 rounded-md">
          {editable ? (
            <>
              <input
                type="text"
                placeholder="Question"
                value={faq.question}
                onChange={(e) => updateFaq(index, "question", e.target.value)}
                className="w-full border p-1 mb-2 rounded"
              />
              <textarea
                placeholder="Answer"
                value={faq.answer}
                onChange={(e) => updateFaq(index, "answer", e.target.value)}
                className="w-full border p-1 rounded"
              />
              <button
                type="button"
                onClick={() => removeFaq(index)}
                className="mt-2 text-red-500 hover:underline"
              >
                Delete
              </button>
            </>
          ) : (
            <>
              <p className="font-semibold">{faq.question}</p>
              <p>{faq.answer}</p>
            </>
          )}
        </div>
      ))}

      {editable && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={addFaq}
            className="bg-blue-500 text-white px-3 py-1 rounded"
          >
            Add FAQ
          </button>
          <button
            type="button"
            onClick={saveFaqs}
            className="bg-green-500 text-white px-3 py-1 rounded"
          >
            Save FAQs
          </button>
        </div>
      )}
    </div>
  );
}
