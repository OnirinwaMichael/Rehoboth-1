/** Christmas decorations show from 1 December to 6 January, then switch off by themselves. */
export const isFestiveSeason = (date: Date = new Date()): boolean => {
  const month = date.getMonth(); // 0 = January
  return month === 11 || (month === 0 && date.getDate() <= 6);
};
