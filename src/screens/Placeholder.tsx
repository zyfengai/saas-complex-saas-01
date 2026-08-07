import { motion } from "framer-motion";
import { useAuth } from "@/auth/AuthContext";
import { ROLE_PERMISSIONS } from "@/auth/roles";
import { useI18n } from "@/i18n";
import { IconLedger } from "@/icons";

export function Placeholder({ title }: { title: string }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const permissions = user ? ROLE_PERMISSIONS[user.role] : [];

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="py-14 md:py-20"
    >
      <span className="border-line text-ink-faint mb-7 flex h-12 w-12 items-center justify-center rounded-[3px] border">
        <IconLedger width={22} height={22} />
      </span>

      <h1 className="font-display text-[32px] leading-tight tracking-[-0.01em] md:text-[42px]">
        {title}
      </h1>
      <p className="label-caps text-clay mt-3">{t.common.empty}</p>
      <p className="text-ink-soft mt-4 max-w-[46ch] text-[16px] leading-relaxed">
        {t.common.emptyBody}
      </p>

      <div className="border-line mt-10 border-t pt-6">
        <h2 className="label-caps text-ink-soft">{t.common.permissions}</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {permissions.map((permission) => (
            <li
              key={permission}
              className="border-line bg-paper-deep text-ink-soft rounded-[3px] border px-2.5 py-1.5 text-[12px] tracking-[0.04em]"
            >
              {permission}
            </li>
          ))}
        </ul>
      </div>
    </motion.section>
  );
}
