// components/StarRatingInput.tsx
import { FaStar } from 'react-icons/fa';

type Props = {
  value: number;
  onChange: (value: number) => void;
};

export default function StarRatingInput({ value, onChange }: Props) {
  return (
    <div className="flex gap-1 items-center">
      {Array.from({ length: 5 }).map((_, index) => {
        const starValue = index + 1;
        return (
          <button
            key={index}
            type="button"
            onClick={() => onChange(starValue)}
            className="focus:outline-none"
          >
            <FaStar
              size={24}
              className={
                starValue <= value ? 'text-yellow-400' : 'text-gray-300'
              }
            />
          </button>
        );
      })}
    </div>
  );
}
