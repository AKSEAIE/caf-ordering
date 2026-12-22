// The single admin is whoever signs in with ADMIN_EMAIL. No email set means
// nobody is admin (safer than everybody).
export function isAdminEmail(email: unknown, adminEmail: string | undefined): boolean {
  if (!adminEmail?.trim() || typeof email !== "string") return false;
  return email.trim().toLowerCase() === adminEmail.trim().toLowerCase();
}
