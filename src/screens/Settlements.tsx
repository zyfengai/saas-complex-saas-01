import { useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { useI18n } from "@/i18n";
import { useAuth } from "@/auth/AuthContext";
import { formatAmount } from "@/lib/money";
import { normalizeArabic } from "@/lib/transliterate";
import { fullName, usePatients } from "@/data/patients";
import {
  buildGroups,
  isSettleable,
  ledgerFor,
  useSettlements,
  type SettlementLine,
  type SupplierGroup,
  type SupplierPayment,
} from "@/data/settlements";
import { SupplierPaymentModal } from "@/components/SupplierPaymentModal";
import { SettlementRecord } from "@/sections/SettlementRecord";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Toast } from "@/components/Toast";
import { IconBank, IconSearch, IconChevronDown } from "@/icons";

type Scope = "all" | "referral" | "in_house";

/** Ledger figure with a caption, sized for a row of headline numbers. */
function Figure({
  label,
  value,
  tone = "ink",
  note,
}: {
  label: string;
  value: string;
  tone?: "ink" | "clay" | "moss" | "soft";
  note?: string;
}) {
  const colour =
    tone === "clay"
      ? "text-clay"
      : tone === "moss"
        ? "text-moss"
        : tone === "soft"
          ? "text-ink-soft"
          : "text-ink";
  return (
    <div className="min-w-0">
      <p className="label-caps text-ink-soft">{label}</p>
      <p className={`mt-1.5 text-[21px] tabular-nums ${colour}`}>{value}</p>
      {note && <p className="text-ink-faint mt-1 text-[12px]">{note}</p>}
    </div>
  );
}

/** Matches on either script, so the desk can type Arabic or Latin. */
function matches(line: SettlementLine, query: string) {
  if (!query) return true;
  const needle = normalizeArabic(query).toLowerCase();
  const hay = [
    line.patient.id,
    fullName(line.patient, "en"),
    fullName(line.patient, "ar"),
    line.charge.code,
    line.charge.name,
    line.charge.nameAr,
    line.charge.provider,
    line.charge.providerAr,
  ]
    .join(" ")
    .toLowerCase();
  return normalizeArabic(hay).includes(needle);
}

export function Settlements() {
  const { t, lang } = useI18n();
  const { can, user, pinRef } = useAuth();
  const s = t.settlements;

  const { patients } = usePatients();
  const { payments, record, remove, prime } = useSettlements();

  const [scope, setScope] = useState<Scope>("referral");
  const [unpaidOnly, setUnpaidOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [openLine, setOpenLine] = useState<string | null>(null);
  const [payFor, setPayFor] = useState<SettlementLine | null>(null);
  const [dropPayment, setDropPayment] = useState<SupplierPayment | null>(null);
  const [notice, setNotice] = useState("");

  // Opening balances are laid down once, so a fresh install shows a working
  // ledger instead of an empty page.
  useEffect(() => {
    if (patients.length > 0) prime(patients);
  }, [patients, prime]);

  const seeCosts = can("suppliers.view");
  const seeProfit = can("finance.profit");

  const ledger = useMemo(
    () => ledgerFor(patients, payments),
    [patients, payments],
  );

  const groups = useMemo<SupplierGroup[]>(() => {
    const built = buildGroups(patients, payments);
    return built
      .filter((group) => scope === "all" || group.kind === scope)
      .map((group) => ({
        ...group,
        lines: group.lines.filter(
          (line) =>
            matches(line, query) &&
            (!unpaidOnly ||
              (isSettleable(line.charge) && line.outstanding > 0)),
        ),
      }))
      .filter((group) => group.lines.length > 0);
  }, [patients, payments, scope, query, unpaidOnly]);

  const anyCharge = patients.some((patient) => patient.charges.length > 0);

  if (!seeCosts) {
    return (
      <section>
        <h1 className="text-[27px]">{s.title}</h1>
        <p className="border-line bg-paper-deep text-ink-soft mt-6 border px-5 py-5 text-[15px]">
          {s.priceLocked}
        </p>
      </section>
    );
  }

  function onPaid(draft: Parameters<typeof record>[1]) {
    if (!payFor || !user) return;
    record({ patient: payFor.patient, charge: payFor.charge }, draft, {
      name: user.name,
      nameAr: user.nameAr,
      role: user.role,
      pinRef,
    });
    setNotice(s.saved);
    window.setTimeout(() => setNotice(""), 2600);
  }

  return (
    <section>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[27px]">{s.title}</h1>
          <p className="text-ink-soft mt-1.5 max-w-xl text-[15px]">
            {s.subtitle}
          </p>
        </div>
        <IconBank className="text-ink-faint hidden h-8 w-8 sm:block" />
      </header>

      <div className="border-line mt-7 border-t border-b py-6">
        <p className="label-caps text-ink-soft">{s.ledger}</p>
        <div className="mt-4 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          <Figure label={s.billed} value={formatAmount(ledger.billed, "IQD")} />
          <Figure
            label={s.collected}
            value={formatAmount(ledger.collected, "IQD")}
            tone="moss"
          />
          <Figure
            label={s.patientDue}
            value={formatAmount(ledger.patientDue, "IQD")}
            tone="clay"
          />
          <Figure
            label={s.supplierDue}
            value={formatAmount(ledger.supplierDue, "IQD")}
            tone="soft"
          />
          {ledger.refunded > 0 && (
            <Figure
              label={s.refunded}
              value={formatAmount(ledger.refunded, "IQD")}
              tone="clay"
            />
          )}
          {ledger.credit > 0 && (
            <Figure
              label={s.credit}
              value={formatAmount(ledger.credit, "IQD")}
              tone="moss"
            />
          )}
        </div>

        {seeProfit ? (
          <div className="border-line mt-6 grid gap-x-8 gap-y-6 border-t pt-6 sm:grid-cols-2 lg:grid-cols-4">
            <Figure
              label={s.labCost}
              value={formatAmount(ledger.labCost, "IQD")}
            />
            <Figure
              label={s.referralCost}
              value={formatAmount(ledger.referralCost, "IQD")}
              tone="soft"
            />
            <Figure
              label={s.profit}
              value={formatAmount(ledger.profit, "IQD")}
              tone={ledger.profit < 0 ? "clay" : "moss"}
              note={s.profitNote}
            />
            <Figure
              label={s.billedProfit}
              value={formatAmount(ledger.billedProfit, "IQD")}
              tone="soft"
            />
            {ledger.strandedCost > 0 && (
              <Figure
                label={s.stranded}
                value={formatAmount(ledger.strandedCost, "IQD")}
                tone="clay"
                note={s.strandedNote}
              />
            )}
          </div>
        ) : (
          <p className="border-line text-ink-faint mt-6 border-t pt-4 text-[13px]">
            {s.profitLocked}
          </p>
        )}
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[16rem] flex-1">
          <IconSearch className="text-ink-faint pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={s.searchPlaceholder}
            className="border-line focus:border-ink bg-paper h-11 w-full border ps-10 pe-3 text-[15px] transition-colors duration-150"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(["referral", "in_house", "all"] as Scope[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setScope(key)}
              className={[
                "border px-3.5 py-2.5 text-[13px] transition-colors duration-200",
                scope === key
                  ? "border-ink bg-ink text-paper"
                  : "border-line hover:border-ink",
              ].join(" ")}
            >
              {key === "referral"
                ? s.referral
                : key === "in_house"
                  ? s.inHouse
                  : s.all}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setUnpaidOnly((prev) => !prev)}
            className={[
              "border px-3.5 py-2.5 text-[13px] transition-colors duration-200",
              unpaidOnly
                ? "border-clay bg-clay text-paper"
                : "border-line hover:border-ink",
            ].join(" ")}
          >
            {s.unpaidOnly}
          </button>
        </div>
      </div>

      {groups.length === 0 ? (
        <p className="border-line bg-paper-deep text-ink-soft mt-7 border px-5 py-6 text-[15px]">
          {anyCharge ? s.empty : s.noneBooked}
        </p>
      ) : (
        <div className="mt-7 space-y-8">
          {groups.map((group) => (
            <div key={group.supplier}>
              <div className="border-ink flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b pb-2.5">
                <h2 className="text-[19px]">
                  {lang === "ar" ? group.supplierAr : group.supplier}
                  <span className="text-ink-faint ms-2 text-[13px]">
                    {group.kind === "referral" ? s.referral : s.inHouse} ·{" "}
                    {group.lines.length} {s.lines}
                  </span>
                </h2>
                <div className="flex flex-wrap gap-x-6 text-[13px] tabular-nums">
                  <span>
                    <span className="text-ink-faint">{s.due} </span>
                    {formatAmount(group.due, "IQD")}
                  </span>
                  <span>
                    <span className="text-ink-faint">{s.paid} </span>
                    {formatAmount(group.paid, "IQD")}
                  </span>
                  {group.kind === "referral" && (
                    <span className={group.outstanding > 0 ? "text-clay" : ""}>
                      <span className="text-ink-faint">{s.outstanding} </span>
                      {formatAmount(group.outstanding, "IQD")}
                    </span>
                  )}
                </div>
              </div>

              <div className="border-line border-b">
                <div className="label-caps text-ink-soft border-line grid grid-cols-[1.6fr_1.2fr_auto] gap-4 border-b px-4 py-2.5 sm:grid-cols-[1.5fr_1.4fr_0.8fr_0.8fr_0.8fr_auto]">
                  <span>{s.patient}</span>
                  <span>{s.test}</span>
                  <span className="hidden text-end sm:block">{s.due}</span>
                  <span className="hidden text-end sm:block">{s.paid}</span>
                  <span className="hidden text-end sm:block">
                    {s.outstanding}
                  </span>
                  <span className="w-5" />
                </div>

                {group.lines.map((line) => {
                  const key = line.charge.id;
                  const open = openLine === key;
                  const settleable = isSettleable(line.charge);
                  const dead = line.charge.status === "cancelled";
                  return (
                    <div
                      key={key}
                      className="border-line border-b last:border-b-0"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenLine(open ? null : key)}
                        className="hover:bg-paper-deep grid w-full grid-cols-[1.6fr_1.2fr_auto] items-center gap-4 px-4 py-3.5 text-start transition-colors duration-150 sm:grid-cols-[1.5fr_1.4fr_0.8fr_0.8fr_0.8fr_auto]"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[15px]">
                            {fullName(line.patient, lang)}
                          </span>
                          <span className="text-ink-faint block text-[12px] tabular-nums">
                            {line.patient.id} · {line.charge.addedOn}
                          </span>
                        </span>

                        <span className="min-w-0">
                          <span
                            className={[
                              "block truncate text-[15px]",
                              dead ? "text-ink-soft line-through" : "",
                            ].join(" ")}
                          >
                            {lang === "ar"
                              ? line.charge.nameAr
                              : line.charge.name}
                          </span>
                          <span className="text-ink-faint block text-[12px]">
                            {line.charge.code}
                            {line.charge.duo && ` · ${s.duoZero}`}
                          </span>
                          {dead && (
                            <span className="text-clay block text-[12px]">
                              {s.cancelledLine}
                            </span>
                          )}
                        </span>

                        <span className="hidden text-end text-[15px] tabular-nums sm:block">
                          {formatAmount(line.due, "IQD")}
                        </span>
                        <span className="hidden text-end text-[15px] tabular-nums sm:block">
                          {formatAmount(line.paid, "IQD")}
                        </span>
                        <span className="hidden text-end text-[15px] tabular-nums sm:block">
                          {!settleable ? (
                            <span className="text-ink-faint text-[13px]">
                              —
                            </span>
                          ) : line.outstanding > 0 ? (
                            <span className="text-clay">
                              {formatAmount(line.outstanding, "IQD")}
                            </span>
                          ) : (
                            <span className="text-moss text-[13px]">
                              {s.settled}
                            </span>
                          )}
                        </span>

                        <IconChevronDown
                          className={`text-ink-faint h-5 w-5 transition-transform duration-200 ${
                            open ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {open && (
                          <SettlementRecord
                            line={line}
                            allPatients={patients}
                            onRecord={() => setPayFor(line)}
                            onRemove={(payment) => setDropPayment(payment)}
                          />
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <SupplierPaymentModal
        open={Boolean(payFor)}
        onClose={() => setPayFor(null)}
        patient={payFor?.patient ?? null}
        charge={payFor?.charge ?? null}
        outstanding={payFor?.outstanding ?? 0}
        onSave={onPaid}
      />

      <ConfirmDialog
        open={Boolean(dropPayment)}
        onClose={() => setDropPayment(null)}
        onConfirm={() => {
          if (!dropPayment) return;
          remove(dropPayment.id);
          setNotice(s.removed);
          window.setTimeout(() => setNotice(""), 2600);
        }}
        title={s.removeTitle}
        body={s.removeBody}
        detail={
          dropPayment
            ? `${formatAmount(dropPayment.amountIqd, "IQD")} · ${dropPayment.date}`
            : ""
        }
        confirmLabel={s.removeConfirm}
        cancelLabel={t.common.cancel}
      />

      <Toast message={notice} />
    </section>
  );
}
