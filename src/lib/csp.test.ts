import { expect, it } from "vitest";
import { contentSecurityPolicy } from "./csp";

it("only runs scripts with the nonce, and only talks to our own database", () => {
  const csp = contentSecurityPolicy("abc", "https://x.supabase.co/", false);
  expect(csp).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic';");
  expect(csp).toContain("connect-src 'self' https://x.supabase.co wss://x.supabase.co;");
  expect(csp).not.toContain("unsafe-eval");
});
