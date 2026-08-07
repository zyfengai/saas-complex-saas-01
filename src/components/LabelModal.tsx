import { createPortal } from "react-dom";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/Modal";
import { useI18n } from "@/i18n";
import {
  formatById,
  formatSize,
  slideNumbers,
  toMm,
  useLabelConfig,
  type LabelFormat,
} from "@/data/labels";
import {
  activeCharges,
  fullName,
  householdPeers,
  type Patient,
} from "@/data/patients";
import { LabelSheet, type LabelTicket } from "@/sections/LabelSheet";

const MM_TO_PX = 96 / 25.4;
const PAGE_STYLE_ID = "lm-label-page-box";

/**
 * Replaces the page box for the duration of a label run. Without this the
 * browser lays the run out on A4 and the labels come off the printer in the
 * wrong place; `@page` cannot be scoped any other way.
 */
function useLabelPageBox(format: LabelFormat | null, active: boolean) {
  useEffect(() => {
    if (!active || !format) return;
    const style = document.createElement("style");
    style.id = PAGE_STYLE_ID;
    const w = toMm(format.width, format.unit);
    const h = toMm(format.height, format.unit);
    style.textContent = `@media print { @page { size: ${w}mm ${h}mm; margin: 0; } }`;
    document.head.appendChild(style);
    return () => {
      style.remove();
    };
  }, [active, format]);
}

export function LabelModal({
  open,
  onClose,
  patient,
  allPatients,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient | null;
  allPatients: Patient[];
}) {
  const { t, lang, date } = useI18n();
  const l = t.labels;
  const { config } = useLabelConfig();

  const [formatId, setFormatId] = useState(config.defaultFormatId);
  const [printer, setPrinter] = useState(config.defaultPrinter);
  const [collectedOn, setCollectedOn] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [copies, setCopies] = useState(1);
  const [slides, setSlides] = useState(2);
  const [withFamily, setWithFamily] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [testId, setTestId] = useState("");

  const peers = useMemo(
    () => (patient ? householdPeers(allPatients, patient) : []),
    [allPatients, patient],
  );

  useEffect(() => {
    if (!open) return;
    setFormatId(config.defaultFormatId);
    setPrinter(config.defaultPrinter);
    setCollectedOn(new Date().toISOString().slice(0, 10));
    setCopies(1);
    setSlides(2);
    setWithFamily(false);
    setPicked([]);
    setTestId("");
  }, [open, patient?.id, config.defaultFormatId, config.defaultPrinter]);

  const format = useMemo(
    () => formatById(config, formatId) ?? config.formats[0] ?? null,
    [config, formatId],
  );
  const isSlide = Boolean(format?.fields.includes("slideNo"));

  useLabelPageBox(format, open);

  const people = useMemo(() => {
    if (!patient) return [];
    const extra = withFamily
      ? peers.filter((peer) => picked.includes(peer.id))
      : [];
    return [patient, ...extra];
  }, [patient, peers, picked, withFamily]);

  const tests = useMemo(
    () => (patient ? activeCharges(patient) : []),
    [patient],
  );
  const chosenTest = tests.find((test) => test.id === testId) ?? null;

  /**
   * One ticket per label that will be printed. Slide stocks number each label
   * in the run; everything else prints plain copies.
   */
  const tickets = useMemo<LabelTicket[]>(() => {
    if (!format) return [];
    const out: LabelTicket[] = [];
    for (const person of people) {
      if (isSlide) {
        const numbers = slideNumbers(person.id, config.slidePrefix, slides);
        numbers.forEach((slideNo, index) => {
          out.push({
            key: `${person.id}-slide-${index}`,
            patient: person,
            collectedOn,
            slideNo,
            testName: chosenTest?.name ?? "",
            testNameAr: chosenTest?.nameAr ?? "",
          });
        });
      } else {
        for (let copy = 0; copy < Math.max(1, copies); copy += 1) {
          out.push({
            key: `${person.id}-copy-${copy}`,
            patient: person,
            collectedOn,
            slideNo: "",
            testName: chosenTest?.name ?? "",
            testNameAr: chosenTest?.nameAr ?? "",
          });
        }
      }
    }
    return out;
  }, [
    format,
    people,
    isSlide,
    slides,
    copies,
    collectedOn,
    chosenTest,
    config.slidePrefix,
  ]);

  const sheetLabels = {
    dob: l.dob,
    collectedOn: l.collectedOn,
    patientId: l.patientId,
    slideNo: l.slideNo,
    test: l.test,
  };

  const print = useCallback(() => {
    window.print();
  }, []);

  if (!patient || !format) return null;

  const previewScale = Math.min(
    1,
    260 / (toMm(format.width, format.unit) * MM_TO_PX),
  );

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        width="xl"
        title={l.title}
        subtitle={`${fullName(patient, lang)} · ${patient.id}`}
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
          <div className="min-w-0">
            <fieldset>
              <legend className="label-caps text-ink-soft">{l.format}</legend>
              <div className="mt-2 space-y-2">
                {config.formats.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setFormatId(entry.id)}
                    aria-pressed={formatId === entry.id}
                    className={[
                      "flex w-full items-baseline justify-between gap-3 border px-3.5 py-2.5 text-start transition-colors duration-150",
                      formatId === entry.id
                        ? "border-ink bg-ink text-paper"
                        : "border-line hover:border-ink/45",
                    ].join(" ")}
                  >
                    <span className="text-[14px]">
                      {lang === "ar" ? entry.nameAr : entry.name}
                    </span>
                    <span className="text-[12px] tabular-nums opacity-70">
                      {formatSize(entry)}
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="border-line mt-5 border-t pt-5">
              <label className="label-caps text-ink-soft block">
                {l.printer}
              </label>
              <select
                value={printer}
                onChange={(event) => setPrinter(event.target.value)}
                className="border-line focus:border-ink bg-paper mt-2 h-11 w-full border px-3 text-[15px]"
              >
                {config.printers.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <p className="text-ink-faint mt-1.5 text-[12px] leading-relaxed">
                {l.printerNote}
              </p>
            </div>

            <div className="border-line mt-5 grid gap-4 border-t pt-5 sm:grid-cols-2">
              <div>
                <label className="label-caps text-ink-soft block">
                  {l.collectedOn}
                </label>
                <input
                  type="date"
                  dir="ltr"
                  value={collectedOn}
                  onChange={(event) => setCollectedOn(event.target.value)}
                  className="border-line focus:border-ink bg-paper mt-2 h-11 w-full border px-3 text-[15px]"
                />
              </div>
              <div>
                <label className="label-caps text-ink-soft block">
                  {isSlide ? l.slideCount : l.copies}
                </label>
                <input
                  type="number"
                  dir="ltr"
                  min={1}
                  max={40}
                  value={isSlide ? slides : copies}
                  onChange={(event) => {
                    const next = Math.max(
                      1,
                      Math.min(40, Number(event.target.value) || 1),
                    );
                    if (isSlide) setSlides(next);
                    else setCopies(next);
                  }}
                  className="border-line focus:border-ink bg-paper mt-2 h-11 w-full border px-3 text-[15px] tabular-nums"
                />
              </div>
            </div>

            {format.fields.includes("testName") && tests.length > 0 && (
              <div className="border-line mt-5 border-t pt-5">
                <label className="label-caps text-ink-soft block">
                  {l.test}
                </label>
                <select
                  value={testId}
                  onChange={(event) => setTestId(event.target.value)}
                  className="border-line focus:border-ink bg-paper mt-2 h-11 w-full border px-3 text-[15px]"
                >
                  <option value="">{l.noTest}</option>
                  {tests.map((test) => (
                    <option key={test.id} value={test.id}>
                      {lang === "ar" ? test.nameAr : test.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="border-line mt-5 border-t pt-5">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={withFamily}
                  disabled={peers.length === 0}
                  onChange={(event) => {
                    setWithFamily(event.target.checked);
                    if (event.target.checked) {
                      setPicked(peers.map((peer) => peer.id));
                    }
                  }}
                  className="accent-clay mt-1 h-4 w-4 shrink-0"
                />
                <span>
                  <span className="block text-[15px]">{l.withFamily}</span>
                  <span className="text-ink-faint block text-[12.5px]">
                    {peers.length === 0 ? l.noFamily : l.familyHint}
                  </span>
                </span>
              </label>

              {withFamily && peers.length > 0 && (
                <ul className="mt-3 space-y-2 ps-7">
                  {peers.map((peer) => (
                    <li key={peer.id}>
                      <label className="flex cursor-pointer items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={picked.includes(peer.id)}
                          onChange={(event) =>
                            setPicked((prev) =>
                              event.target.checked
                                ? [...prev, peer.id]
                                : prev.filter((id) => id !== peer.id),
                            )
                          }
                          className="accent-clay h-4 w-4 shrink-0"
                        />
                        <span className="min-w-0 text-[14px]">
                          <span className="truncate">
                            {fullName(peer, lang)}
                          </span>
                          <span className="tnum text-ink-faint ms-2 text-[12px]">
                            {peer.id}
                          </span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={print}
                disabled={tickets.length === 0}
                className="bg-ink text-paper hover:bg-clay flex-1 px-5 py-3.5 text-[15px] transition-colors duration-200 disabled:opacity-40"
              >
                {l.print} · {tickets.length}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="border-line hover:border-ink border px-5 py-3.5 text-[15px] transition-colors duration-200"
              >
                {t.receiptDoc.close}
              </button>
            </div>
          </div>

          <div className="min-w-0">
            <p className="label-caps text-ink-soft mb-2">
              {l.preview} — {formatSize(format)}
            </p>
            <div className="border-line bg-paper-sunk max-h-[26rem] overflow-auto border p-4">
              <div className="flex flex-wrap gap-3">
                {tickets.slice(0, 8).map((ticket) => (
                  <div
                    key={ticket.key}
                    className="border-line border shadow-[0_10px_24px_-20px_rgba(42,33,26,0.6)]"
                    style={{
                      width:
                        toMm(format.width, format.unit) *
                        MM_TO_PX *
                        previewScale,
                      height:
                        toMm(format.height, format.unit) *
                        MM_TO_PX *
                        previewScale,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        transform: `scale(${previewScale})`,
                        transformOrigin: "top left",
                      }}
                    >
                      <LabelSheet
                        tickets={[ticket]}
                        format={format}
                        lang={lang}
                        printer={printer}
                        labels={sheetLabels}
                        formatDate={date}
                      />
                    </div>
                  </div>
                ))}
              </div>
              {tickets.length > 8 && (
                <p className="text-ink-faint mt-3 text-[12.5px]">
                  {l.andMore.replace("{n}", String(tickets.length - 8))}
                </p>
              )}
            </div>
            <p className="text-ink-faint mt-2 text-[12.5px]">{l.sheetNote}</p>
          </div>
        </div>
      </Modal>

      {open &&
        createPortal(
          <div className="print-host">
            <LabelSheet
              tickets={tickets}
              format={format}
              lang={lang}
              printer={printer}
              labels={sheetLabels}
              formatDate={date}
            />
          </div>,
          document.body,
        )}
    </>
  );
}
