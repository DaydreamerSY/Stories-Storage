/**
 * Helper to resolve bilingual text fields
 * Handles both plain strings and { en, vi } objects
 */
export function t(field, lang = 'en') {
  if (!field) return '';
  if (typeof field === 'string') return field;
  return field[lang] || field.en || '';
}

/**
 * Get status color based on character status
 */
export function getStatusColor(status) {
  const s = (typeof status === 'string' ? status : status?.en || '').toLowerCase();
  if (s.includes('deceased') || s.includes('đã chết')) return '#EF4444';
  if (s.includes('active') || s.includes('hoạt động')) return '#22C55E';
  if (s.includes('missing') || s.includes('mất tích')) return '#F59E0B';
  return '#6B7280';
}

/**
 * Get group icon/emoji
 */
export function getGroupIcon(group) {
  switch (group) {
    case 'heroes': return '🛡️';
    case 'villains': return '💀';
    case 'neutral': return '🔷';
    default: return '●';
  }
}
