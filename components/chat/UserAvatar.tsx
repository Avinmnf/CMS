type UserAvatarProps = {
  name: string;
  imageUrl?: string;
};
export default function UserAvatar({ name, imageUrl }: UserAvatarProps) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={name}
        className="w-10 h-10 sm:w-8 sm:h-8 rounded-full object-cover"
      />
    );
  }
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <div className="w-10 h-10 sm:w-8 sm:h-8 rounded-full bg-gray-400 flex items-center justify-center text-white font-bold text-lg sm:text-sm">
      {initials}
    </div>
  );
}
