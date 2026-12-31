"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { isIos, isStandalone } from "@/lib/device";
import { slugFromCode } from "@/lib/my-cafeterias";
import { createClient } from "@/lib/supabase/client";

// Loaded only when someone scans.
const QrScanner = dynamic(() => import("./qr-scanner").then((m) => m.QrScanner), { ssr: false });

type Problem = "notACafeteria" | "unknown" | "failed" | "noCamera";

// Scan or type, check it exists, then open it: opening is what saves it.
export function AddCafeteria({ first }: { first: boolean }) {
  const t = useTranslations("customer.home");
  const router = useRouter();
  const [scanning, setScanning] = useState(false);
  const [asking, setAsking] = useState(false);
  const [checking, setChecking] = useState(false);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);

  const open = useCallback(
    async (code: string) => {
      setScanning(false);
      setProblem(null);
      const slug = slugFromCode(code);
      if (!slug) return setProblem("notACafeteria");
      setChecking(true);
      const { data, error } = await createClient().from("cafeterias").select("slug").eq("slug", slug).maybeSingle();
      if (data) return router.push(`/${slug}`);
      setChecking(false);
      setProblem(error ? "failed" : "unknown");
    },
    [router],
  );
  const noCamera = useCallback(() => {
    setScanning(false);
    setProblem("noCamera");
  }, []);

  return (
    <section className="flex flex-col gap-4">
      {!first && <h2 className="text-xl">{t("add")}</h2>}
      {/* The iPhone camera opens Safari, which keeps a list of its own. */}
      {!first && isIos() && isStandalone() && <p>{t("scanHere")}</p>}
      {scanning && (
        <div className="flex flex-col gap-2">
          <p>{t("aim")}</p>
          <QrScanner onCode={open} onNoCamera={noCamera} />
        </div>
      )}
      <Button
        variant={first && !scanning ? "primary" : "secondary"}
        size="lg"
        disabled={checking}
        onClick={() => {
          setProblem(null);
          setAsking(true);
          setScanning(!scanning);
        }}
      >
        {!scanning && <Icon name="qr" />}
        {scanning ? t("stopScan") : t("scan")}
      </Button>
      {problem && <Notice tone="error">{t(problem)}</Notice>}
      {asking && (
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void open(text);
          }}
        >
          <div className="flex-1">
            <Field label={t("link")}>
              <input
                required
                dir="ltr"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t("linkPlaceholder")}
                className={inputClass}
              />
            </Field>
          </div>
          <Button type="submit" variant="secondary" className="min-h-12" disabled={checking}>
            {t("open")}
          </Button>
        </form>
      )}
    </section>
  );
}
