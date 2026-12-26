import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Check, Download, LoaderCircle, Moon } from "lucide-react";

import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/i18n/index.jsx";
import {
  campaignService,
  loreService,
  storyService,
  timelineService,
  universeService,
} from "@/services/api-client";
import { downloadJson, pluralize } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Overline } from "@/components/ui/card";

const MOTION_KEY = "lorekeeper_reduce_motion";

function SettingRow({ title, description, children }) {
  return (
    <div className="flex flex-col gap-3 border-b border-border py-5 last:border-b-0 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
      <div className="min-w-0 sm:max-w-[52ch]">
        <p className="text-[14px] font-medium text-ink">{title}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">{description}</p>
      </div>

      <div className="shrink-0">{children}</div>
    </div>
  );
}

export function SettingsPage() {
  const { user } = useAuth();

  const [universeCount, setUniverseCount] = useState(0);
  const { locale, setLocale, t } = useI18n();
  const [reduceMotion, setReduceMotion] = useState(
    () => localStorage.getItem(MOTION_KEY) === "true",
  );
  const [isExporting, setIsExporting] = useState(false);
  const [exported, setExported] = useState(false);

  useEffect(() => {
    let active = true;

    universeService
      .list()
      .then((data) => {
        if (active) setUniverseCount(data.length);
      })
      .catch(() => {
        if (active) setUniverseCount(0);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.reduceMotion = String(reduceMotion);
    localStorage.setItem(MOTION_KEY, String(reduceMotion));
  }, [reduceMotion]);

  async function handleExport() {
    setIsExporting(true);
    setExported(false);

    try {
      const [universes, lore, events, stories, campaigns] = await Promise.all([
        universeService.list(),
        loreService.list(),
        timelineService.list(),
        storyService.listMine(),
        campaignService.list(),
      ]);

      downloadJson("lorekeeper-archive.json", {
        exportedAt: new Date().toISOString(),
        keeper: user?.name ?? null,
        universes,
        lore,
        timeline: events,
        stories,
        campaigns,
      });

      setExported(true);
      setTimeout(() => setExported(false), 2500);
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <>
      <PageHeader
        overline="Account / Settings"
        title="Settings"
        description="Preferensi tampilan dan akunmu. Data cerita dan universe tersimpan di server."
      />

      <div className="max-w-[760px]">
        <section>
          <Overline className="mb-2">Reading &amp; motion</Overline>

          <SettingRow
            title={t("settings.language")}
            description={t("settings.languageBody")}
          >
            <div className="flex flex-wrap gap-2">
              <Button
                variant={locale === "en" ? "quiet" : "outline"}
                size="sm"
                onClick={() => setLocale("en")}
              >
                English
              </Button>
              <Button
                variant={locale === "id" ? "quiet" : "outline"}
                size="sm"
                onClick={() => setLocale("id")}
              >
                Bahasa Indonesia
              </Button>
            </div>
          </SettingRow>

          <SettingRow
            title="Reduce motion"
            description="Turn off cover lifts, clip reveals, and drawer transitions. Your operating system's reduced-motion setting is respected automatically, whether or not this is on."
          >
            <Button
              variant={reduceMotion ? "quiet" : "outline"}
              size="sm"
              onClick={() => setReduceMotion((value) => !value)}
              aria-pressed={reduceMotion}
            >
              <Moon className="size-4" aria-hidden="true" />
              {reduceMotion ? "Motion reduced" : "Reduce motion"}
            </Button>
          </SettingRow>
        </section>

        <section className="mt-10">
          <Overline className="mb-2">Archive</Overline>

          <SettingRow
            title="Export archive"
            description={`Download ${pluralize(universeCount, "universe")}, every lore entry, timeline event, story and campaign as a single JSON file.`}
          >
            <Button variant="outline" size="sm" onClick={handleExport} disabled={isExporting}>
              {isExporting ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  Preparing…
                </>
              ) : exported ? (
                <>
                  <Check className="size-4 text-positive" aria-hidden="true" />
                  Exported
                </>
              ) : (
                <>
                  <Download className="size-4" aria-hidden="true" />
                  Export JSON
                </>
              )}
            </Button>
          </SettingRow>

          <SettingRow
            title="Storage"
            description="Cerita, universe, entri dan kampanye tersimpan di database PostgreSQL di server, bukan di browser ini. Kamu bisa masuk dari perangkat lain dengan akun yang sama."
          >
            <span className="label-box border-border-strong text-ink-faint">Server</span>
          </SettingRow>

          <SettingRow
            title="Reset archive"
            description="Mengembalikan data contoh ke kondisi awal. Dijalankan dari server dengan perintah npm run seed, dan menghapus semua cerita yang sudah kamu buat."
          >
            <span className="label-box border-border-strong text-ink-faint">
              npm run seed
            </span>
          </SettingRow>
        </section>

        <section className="mt-10">
          <Overline className="mb-2">Account</Overline>

          <SettingRow
            title="Profile"
            description="Change the name shown on your stories, universe plates, and in the header."
          >
            <Button variant="outline" size="sm" asChild>
              <Link to="/profile">Open profile</Link>
            </Button>
          </SettingRow>

          <SettingRow
            title="Membership"
            description="Signed in as the mock keeper account for this browser session."
          >
            <span className="text-[12px] text-ink-faint">{user?.email ?? "—"}</span>
          </SettingRow>
        </section>
      </div>
    </>
  );
}
