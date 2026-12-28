export function cleanTitle(title: unknown): string {
  const value = typeof title === 'string' ? title.trim() : '';
  if (!value || value.length > 200) throw new Error('Title must be 1 to 200 characters');
  return value;
}
