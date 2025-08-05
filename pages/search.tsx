import { useRouter } from "next/router";

const SearchPage = () => {
  const router = useRouter();
  const { q } = router.query;

  return (
    <div style={{ padding: 20 }}>
      <h1>نتایج جستجو برای: {q}</h1>
      {/* اینجا می‌تونی کد جستجوی واقعی رو اضافه کنی */}
    </div>
  );
};

export default SearchPage;
