/**
 * Age helpers used for 18+ verification.
 */
export const yearsSince = (date, now = new Date()) => {
  const dob = new Date(date);
  if (Number.isNaN(dob.getTime())) return NaN;
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - dob.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < dob.getUTCDate())) age -= 1;
  return age;
};

export const isAdult = (dateOfBirth) => yearsSince(dateOfBirth) >= 18;
