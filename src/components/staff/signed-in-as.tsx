import { getTranslations } from "next-intl/server";
import { Notice } from "@/components/ui/notice";
import { loginLabel } from "@/lib/manage/worker-login";
import { createClient } from "@/lib/supabase/server";

// Staff and admin share one session per browser. Someone sent here from a page
// their account can't open needs to know why they see a sign-in form.
export async function SignedInAs() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = data?.claims.email;
  if (!email) return null;
  const t = await getTranslations("staff.login");
  return (
    <Notice tone="look">
      {t.rich("signedInAs", { email: loginLabel(email), b: (text) => <bdi className="font-semibold">{text}</bdi> })}
    </Notice>
  );
}
