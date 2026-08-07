import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import { LanguageToggle } from "@/components/LanguageToggle";
import { SessionCountdown } from "@/components/SessionCountdown";
import { Wordmark } from "@/components/Wordmark";
import { useI18n } from "@/i18n";
import {
  IconChevronDown,
  IconLock,
  IconReceipt,
  IconShield,
  IconUser,
} from "@/icons";

export function TopBar({
  onOpenSecurity,
  onOpenReceiptTemplate,
}: {
  onOpenSecurity: () => void;
  onOpenReceiptTemplate: () => void;
}) {
  const { t, lang } = useI18n();
  const { user, lockNow, signOut, can } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const roleLabel = user ? t.roles[user.role] : "";
  const displayName = user ? (lang === "ar" ? user.nameAr : user.name) : "";

  return (
    <header className="border-line relative z-30 border-b">
      <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-4 px-5 py-4 md:px-10">
        <Wordmark />

        <div className="flex items-center gap-3 md:gap-6">
          <LanguageToggle />

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="border-line hover:border-ink/50 flex items-center gap-2 border px-3 py-2 transition-colors duration-150"
            >
              <IconUser width={17} height={17} className="text-ink-soft" />
              <span className="max-w-[9rem] truncate text-[14px] whitespace-nowrap">
                {roleLabel}
              </span>
              <IconChevronDown
                width={14}
                height={14}
                className={[
                  "text-ink-faint transition-transform duration-200",
                  menuOpen ? "rotate-180" : "",
                ].join(" ")}
              />
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  role="menu"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="bg-paper border-line absolute end-0 mt-2 w-64 rounded-[4px] border shadow-[0_18px_40px_-24px_rgba(42,33,26,0.55)]"
                >
                  <div className="border-line border-b px-4 py-3">
                    <p className="label-caps text-ink-faint">
                      {t.topbar.signedInAs}
                    </p>
                    <p className="font-display mt-1 text-[17px] leading-tight">
                      {displayName}
                    </p>
                  </div>
                  <div className="py-1">
                    {can("security.manage") && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenSecurity();
                        }}
                        className="hover:bg-paper-deep flex w-full items-center gap-2.5 px-4 py-2.5 text-start text-[14px] transition-colors"
                      >
                        <IconShield
                          width={16}
                          height={16}
                          className="text-ink-soft"
                        />
                        {t.topbar.security}
                      </button>
                    )}
                    {can("finance.manage") && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenReceiptTemplate();
                        }}
                        className="hover:bg-paper-deep flex w-full items-center gap-2.5 px-4 py-2.5 text-start text-[14px] transition-colors"
                      >
                        <IconReceipt
                          width={16}
                          height={16}
                          className="text-ink-soft"
                        />
                        {t.receiptTpl.menu}
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        lockNow();
                      }}
                      className="hover:bg-paper-deep flex w-full items-center gap-2.5 px-4 py-2.5 text-start text-[14px] transition-colors"
                    >
                      <IconLock
                        width={16}
                        height={16}
                        className="text-ink-soft"
                      />
                      {t.topbar.lockNow}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        signOut();
                      }}
                      className="hover:bg-paper-deep text-clay w-full px-4 py-2.5 text-start text-[14px] transition-colors"
                    >
                      {t.topbar.signOut}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <span
            className="bg-line hidden h-6 w-px sm:block"
            aria-hidden="true"
          />

          <SessionCountdown />
        </div>
      </div>
    </header>
  );
}
