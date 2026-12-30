// Workers sign in with a name their owner picks, like "ali@al-madina". The
// auth system wants an email, so it is stored under a domain that can never
// receive mail (.invalid is reserved for this). Owners therefore can't make an
// account on somebody's real address.
const SUFFIX = ".workers.invalid";

export const workerEmail = (name: string, slug: string) => `${name}@${slug}${SUFFIX}`;

export const isWorkerEmail = (email: string) => email.endsWith(SUFFIX);

// What people see and type.
export const loginLabel = (email: string) => (isWorkerEmail(email) ? email.slice(0, -SUFFIX.length) : email);

// From the sign-in box: "ali@al-madina" (no dot after the @) is a worker.
export function signInEmail(typed: string): string {
  const login = typed.trim().toLowerCase();
  return /^[^@\s]+@[a-z0-9-]+$/.test(login) ? login + SUFFIX : login;
}

export function parseWorkerName(typed: string): string | null {
  const name = typed.trim().toLowerCase();
  return name.length <= 30 && /^[a-z0-9]+([._-][a-z0-9]+)*$/.test(name) ? name : null;
}
