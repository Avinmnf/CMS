import React, { useEffect, useState } from "react";

interface AverageRatingProps {
  productId: string;
}

export default function AverageRating({ productId }: AverageRatingProps) {
  const [average, setAverage] = useState<number | null>(null);
  const [count, setCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function fetchAverage() {
      try {
        const res = await fetch(
          `http://localhost:3003/ratings-average?productId=${productId}`
        );

        if (!res.ok) {
          // Treat non-OK as no ratings
          if (isMounted) {
            setAverage(null);
            setCount(0);
          }
          return;
        }

        const data = await res.json();

        if (isMounted) {
          // If API returns invalid data, treat as no ratings
          if (typeof data.average === "number" && !isNaN(data.average)) {
            setAverage(data.average);
            setCount(data.count || 0);
          } else {
            setAverage(null);
            setCount(0);
          }
        }
      } catch (err) {
        // Silently bypass any network or parse errors
        if (isMounted) {
          setAverage(null);
          setCount(0);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchAverage();

    return () => {
      isMounted = false;
    };
  }, [productId]);

  if (loading) {
    return <p className="text-gray-500 text-sm">Loading rating...</p>;
  }

  if (average === null) {
    return <p className="text-gray-500 text-sm">No ratings yet</p>;
  }
// this code bypasses any errors for making sure everyone could see the posts list even when they dont have access to the website
  return (
    <div className="flex items-center space-x-2">
      <div className="flex">
        {Array.from({ length: 5 }).map((_, i) => (
          <svg
            key={i}
            xmlns="http://www.w3.org/2000/svg"
            className={`h-5 w-5 ${
              i < Math.round(average) ? "text-yellow-400" : "text-gray-300"
            }`}
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.974a1 1 0 00.95.69h4.178c.969 0 1.371 1.24.588 1.81l-3.384 2.46a1 1 0 00-.364 1.118l1.287 3.974c.3.921-.755 1.688-1.54 1.118l-3.384-2.46a1 1 0 00-1.176 0l-3.384 2.46c-.784.57-1.838-.197-1.539-1.118l1.287-3.974a1 1 0 00-.364-1.118L2.045 9.4c-.783-.57-.38-1.81.588-1.81h4.178a1 1 0 00.95-.69l1.287-3.974z" />
          </svg>
        ))}
      </div>

      <span className="text-sm font-medium text-gray-700">
        {average.toFixed(1)}
      </span>

      <span className="text-sm text-gray-500">({count})</span>
    </div>
  );
}
