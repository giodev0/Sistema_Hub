export function isInstitutionalEmail(email, domains) {
  if (typeof email !== 'string') return false;
  const parts = email.trim().toLowerCase().split('@');
  return parts.length === 2 && Boolean(parts[0]) && domains.includes(parts[1]);
}
