// lib/persianDate.ts

export function toPersianDate(gDate: Date) {
  const gDaysInMonth = [31, 28 + (isLeap(gDate.getFullYear()) ? 1 : 0), 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const jDaysInMonth = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];

  let gy = gDate.getFullYear() - 1600;
  let gm = gDate.getMonth();
  let gd = gDate.getDate() - 1;

  let gDayNo =
    365 * gy +
    Math.floor((gy + 3) / 4) -
    Math.floor((gy + 99) / 100) +
    Math.floor((gy + 399) / 400);

  for (let i = 0; i < gm; ++i) gDayNo += gDaysInMonth[i];
  gDayNo += gd;

  let jDayNo = gDayNo - 79;

  const jNp = Math.floor(jDayNo / 12053);
  jDayNo %= 12053;

  let jy = 979 + 33 * jNp + 4 * Math.floor(jDayNo / 1461);
  jDayNo %= 1461;

  if (jDayNo >= 366) {
    jy += Math.floor((jDayNo - 1) / 365);
    jDayNo = (jDayNo - 1) % 365;
  }

  let jm = 0;
  for (; jm < 11 && jDayNo >= jDaysInMonth[jm]; ++jm) {
    jDayNo -= jDaysInMonth[jm];
  }
  const jd = jDayNo + 1;

  return {
    year: jy,
    month: jm + 1, // 1–12
    day: jd,
    format: (pattern = "YYYY-MM-DD") =>
      pattern
        .replace("YYYY", String(jy))
        .replace("MM", String(jm + 1).padStart(2, "0"))
        .replace("DD", String(jd).padStart(2, "0")),
  };
}

function isLeap(year: number) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}
