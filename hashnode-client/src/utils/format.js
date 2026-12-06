export const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || '?';

export const wordCount = (text = '') =>
  text.trim() ? text.trim().split(/\s+/).length : 0;

/** Rough reading time at ~200 words per minute (0 for empty content). */
export const readingTime = (text = '') => {
  const words = wordCount(text);
  return words === 0 ? 0 : Math.max(1, Math.round(words / 200));
};
