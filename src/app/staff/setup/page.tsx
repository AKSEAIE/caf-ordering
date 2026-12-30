import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { signOut } from "../actions";
import { AccountPage } from "@/components/staff/account-page";
import { SetupForm } from "@/components/staff/setup-form";
import { Button } from "@/components/ui/button";
import { isAdminEmail } from "@/lib/admin/is-admin";
import { siteUrl } from "@/lib/site-url";
import { getStaffContext } from "@/lib/staff";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("staff.account"))("setup.title") };
}

// Signed in, but no cafeteria yet.
export default async function SetupPage() {
  const { cafeteria, email } = await getStaffContext();
  if (cafeteria) redirect("/staff");
  if (isAdminEmail(email, process.env.ADMIN_EMAIL)) redirect("/staff/login");
  const t = await getTranslations("staff");

  return (
    <AccountPage>
      <SetupForm host={(await siteUrl()).replace(/^https?:\/\//, "")} />
      <form action={signOut}>
        <Button type="submit" variant="secondary">
          {t("signOut")}
        </Button>
      </form>
    </AccountPage>
  );
}
