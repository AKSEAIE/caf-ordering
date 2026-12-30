import Link from "next/link";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { adminSignOut } from "@/app/staff/actions";
import { Button } from "@/components/ui/button";
import { TopBar } from "@/components/ui/top-bar";
import { requireAdmin } from "@/lib/admin/require-admin";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const t = await getTranslations("admin");
  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar title={<Link href="/admin">{t("title")}</Link>}>
        <form action={adminSignOut}>
          <Button type="submit" variant="bar">
            {t("signOut")}
          </Button>
        </form>
      </TopBar>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 pt-6 pb-16">{children}</main>
    </div>
  );
}
