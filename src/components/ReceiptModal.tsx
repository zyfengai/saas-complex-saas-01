import { createPortal } from "react-dom";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Modal } from "@/components/Modal";
import { useI18n } from "@/i18n";
import { ReceiptDocument, type ReceiptData } from "@/sections/ReceiptDocument";
import type { ReceiptConfig, ReceiptLang } from "@/data/receiptConfig";
import {
  householdPeers,
  type Patient,
  type PatientPayment,
} from "@/data/patients";

const MM_TO_PX = 96 / 25.4;
const A4_WIDTH_PX = 210 * MM_TO_PX;
/** Below this the slip stops being legible, so it is never squeezed further. */
const MIN_FIT = 0.55;

const LANG_OPTIONS: ReceiptLang[] = ["en", "ar", "both"];

export function ReceiptModal({
  open,
  onClose,
  patient,
  payment,
  allPatients,
  config,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient | null;
  payment: PatientPayment | null;
  allPatients: Patient[];
  config: ReceiptConfig;
}) {
  const { t } = useI18n();

  const [withFamily, setWithFamily] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [lang, setLang] = useState<ReceiptLang>(config.language);
  const [fit, setFit] = useState(1);
  const [previewScale, setPreviewScale] = useState(0.5);

  const pageRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  const peers = useMemo(
    () => (patient ? householdPeers(allPatients, patient) : []),
    [allPatients, patient],
  );

  useEffect(() => {
    if (!open) return;
    setWithFamily(false);
    setPicked(peers.map((peer) => peer.id));
    setLang(config.language);
  }, [open, patient?.id, config.language]);

  const effective = useMemo<ReceiptConfig>(
    () => ({ ...config, language: lang }),
    [config, lang],
  );

  const members = useMemo(
    () => (withFamily ? peers.filter((peer) => picked.includes(peer.id)) : []),
    [withFamily, peers, picked],
  );

  const data: ReceiptData | null =
    patient && payment ? { main: patient, members, payment } : null;

  const formatDate = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(
      lang === "ar" ? "ar-u-nu-latn" : "en-GB",
      { day: "2-digit", month: "short", year: "numeric" },
    );
    return (iso: string) =>
      formatter.format(
        new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T00:00:00` : iso),
      );
  }, [lang]);

  // Re-measure whenever anything that changes the slip's length changes.
  const signature = `${payment?.id ?? ""}|${members.map((m) => m.id).join(",")}|${lang}|${JSON.stringify(effective)}`;

  useLayoutEffect(() => {
    setFit(1);
  }, [signature, open]);

  // Arabic and serif faces change the slip's length, so it is measured again
  // once they have actually landed.
  useEffect(() => {
    if (!open || !document.fonts) return;
    let live = true;
    document.fonts.ready.then(() => {
      if (live) setFit(1);
    });
    return () => {
      live = false;
    };
  }, [open, signature]);

  useLayoutEffect(() => {
    if (!open || fit !== 1) return;
    const page = pageRef.current;
    const body = bodyRef.current;
    if (!page || !body) return;
    // clientHeight still carries the sheet's margins, so they come off before
    // the content is compared against the space it actually has.
    const box = window.getComputedStyle(page);
    const available =
      page.clientHeight -
      parseFloat(box.paddingTop || "0") -
      parseFloat(box.paddingBottom || "0");
    const natural = body.scrollHeight;
    if (natural > available && available > 0) {
      setFit(Math.max(MIN_FIT, available / natural));
    }
  }, [open, fit, signature]);

  // The preview shows a true A4 sheet shrunk to whatever room the modal has.
  useLayoutEffect(() => {
    if (!open) return;
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () =>
      setPreviewScale(Math.min(1, frame.clientWidth / A4_WIDTH_PX));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [open]);

  const print = useCallback(() => {
    window.print();
  }, []);

  if (!data) return null;

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        width="xl"
        title={t.receiptDoc.title}
        subtitle={t.receiptDoc.subtitle}
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
          <div>
            <fieldset>
              <legend className="label-caps text-ink-soft">
                {t.receiptDoc.language}
              </legend>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {LANG_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setLang(option)}
                    aria-pressed={lang === option}
                    className={[
                      "border px-2 py-2 text-[13px] transition-colors duration-150",
                      lang === option
                        ? "border-ink bg-ink text-paper"
                        : "border-line hover:border-ink/45",
                    ].join(" ")}
                  >
                    {t.receiptDoc[option]}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="border-line mt-6 border-t pt-5">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={withFamily}
                  disabled={peers.length === 0}
                  onChange={(e) => setWithFamily(e.target.checked)}
                  className="accent-clay mt-1 h-4 w-4 shrink-0"
                />
                <span>
                  <span className="block text-[15px]">
                    {t.receiptDoc.includeFamily}
                  </span>
                  <span className="text-ink-faint block text-[12.5px]">
                    {peers.length === 0
                      ? t.receiptDoc.noFamily
                      : t.receiptDoc.familyHint}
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
                          onChange={(e) =>
                            setPicked((prev) =>
                              e.target.checked
                                ? [...prev, peer.id]
                                : prev.filter((id) => id !== peer.id),
                            )
                          }
                          className="accent-clay h-4 w-4 shrink-0"
                        />
                        <span className="min-w-0 text-[14px]">
                          <span className="truncate">
                            {[peer.given.en, peer.surname.en]
                              .filter(Boolean)
                              .join(" ")}
                          </span>
                          <span className="tnum text-ink-faint ms-2 text-[12px] tracking-[0.08em]">
                            {peer.id}
                          </span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <p className="text-ink-faint border-line mt-6 border-t pt-5 text-[12.5px]">
              {t.receiptDoc.cancelledNote}
            </p>
            {fit < 1 && (
              <p className="text-ink-soft mt-2 text-[12.5px]">
                {t.receiptDoc.shrunk} {Math.round(fit * 100)}%
              </p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={print}
                className="bg-ink text-paper hover:bg-clay flex-1 px-5 py-3.5 text-[15px] transition-colors duration-200"
              >
                {t.receiptDoc.print}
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

          <div>
            <p className="label-caps text-ink-soft mb-2">
              {t.receiptDoc.preview}
            </p>
            <div
              ref={frameRef}
              className="border-line overflow-hidden border shadow-[0_18px_40px_-30px_rgba(42,33,26,0.6)]"
              style={{ height: 296 * MM_TO_PX * previewScale }}
            >
              <div
                style={{
                  transform: `scale(${previewScale})`,
                  transformOrigin: "top left",
                }}
              >
                <ReceiptDocument
                  ref={pageRef}
                  bodyRef={bodyRef}
                  data={data}
                  config={effective}
                  fit={fit}
                  formatDate={formatDate}
                />
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {open &&
        createPortal(
          <div className="print-host">
            <ReceiptDocument
              data={data}
              config={effective}
              fit={fit}
              formatDate={formatDate}
            />
          </div>,
          document.body,
        )}
    </>
  );
}
