import { motion } from "framer-motion";
import { useI18n } from "@/i18n";
import { balanceOf, paidOf, subtotalOf, type LabOrder } from "@/data/order";

export function PaymentReceipt({ order }: { order: LabOrder }) {
  const { t, lang, money, num } = useI18n();

  const subtotal = subtotalOf(order);
  const paid = paidOf(order);
  const balance = balanceOf(order);

  return (
    <section
      className="md:border-line py-8 md:border-s md:ps-10 md:py-10"
      aria-label={t.receipt.amount}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.45,
          delay: 0.08,
          ease: [0.22, 0.61, 0.36, 1],
        }}
        className="border-line bg-paper-deep rounded-[4px] border px-5 py-6 sm:px-8 sm:py-8"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[440px] border-collapse text-start">
            <thead>
              <tr className="border-line border-b">
                <th
                  scope="col"
                  className="label-caps text-ink-soft pb-3 text-start font-normal"
                >
                  {t.receipt.testInvestigation}
                </th>
                <th
                  scope="col"
                  className="label-caps text-ink-soft pb-3 text-end font-normal"
                >
                  {t.receipt.qty}
                </th>
                <th
                  scope="col"
                  className="label-caps text-ink-soft pb-3 text-end font-normal"
                >
                  {t.receipt.unitPrice}
                </th>
                <th
                  scope="col"
                  className="label-caps text-ink-soft pb-3 text-end font-normal"
                >
                  {t.receipt.amount}
                </th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr
                  key={item.id}
                  className="border-line-soft hover:bg-paper-sunk/50 border-b border-dotted transition-colors duration-150"
                >
                  <td className="py-3.5 pe-4 text-[16px]">
                    {lang === "ar" ? item.nameAr : item.name}
                  </td>
                  <td className="tnum py-3.5 text-end text-[16px]">
                    {num(item.qty)}
                  </td>
                  <td className="tnum py-3.5 text-end text-[16px]">
                    {money(item.unitPrice)}
                  </td>
                  <td className="tnum py-3.5 text-end text-[16px]">
                    {money(item.qty * item.unitPrice)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="mt-6">
          <div className="flex items-baseline justify-between py-1.5">
            <dt className="label-caps text-ink-soft">{t.receipt.subtotal}</dt>
            <dd className="tnum text-[16px]">{money(subtotal)}</dd>
          </div>
          <div className="border-line flex items-baseline justify-between border-b py-1.5 pb-4">
            <dt className="label-caps text-ink-soft">{t.receipt.paidAmount}</dt>
            <dd className="tnum text-[16px]">{money(paid)}</dd>
          </div>
          <div className="flex items-baseline justify-between pt-5">
            <dt className="label-caps text-ink font-semibold">
              {t.receipt.balanceDue}
            </dt>
            <dd
              className={[
                "tnum font-display text-[30px] leading-none sm:text-[34px]",
                balance > 0 ? "text-clay" : "text-moss",
              ].join(" ")}
            >
              {money(balance)}
            </dd>
          </div>
          {balance === 0 && (
            <p className="text-moss label-caps mt-3 text-end">
              {t.receipt.settled}
            </p>
          )}
        </dl>
      </motion.div>
    </section>
  );
}
