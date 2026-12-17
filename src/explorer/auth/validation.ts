/** Same rules as the server (server/index.mjs), so inline errors match what it would say. */
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

export function emailError(email: string): string | null {
  return EMAIL_RE.test(email.trim()) ? null : 'Enter a valid email address.';
}

export function passwordError(password: string): string | null {
  if (password.length < 8) return 'Use at least 8 characters.';
  if (password.length > 200) return 'Use at most 200 characters.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Use at least one letter and one number.';
  return null;
}
