import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { PaymentModal } from "@/components/PaymentModal";
import { useI18n } from "@/i18n";
import { IconCheck } from "@/icons";
import { PatientHeader } from "@/sections/PatientHeader";
import { OrderTimeline } from "@/sections/OrderTimeline";
import { PaymentReceipt } from "@/sections/PaymentReceipt";
import {
  balanceOf,
  ORDER_STAGES,
  SEED_ORDER,
  type LabOrder,
  type OrderStage,
  type PaymentMethod,
} from "@/data/order";

export function OrderRecord() {
  const { t } = useI18n();
  const [order, setOrder] = useState<LabOrder>(SEED_ORDER);
  const [payOpen, setPayOpen] = useState(false);
  const [notice, setNotice] = useState("");

  const balance = balanceOf(order);

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2600);
  };

  const recordPayment = (
    amount: number,
    method: PaymentMethod,
    reference: string,
  ) => {
    setOrder((prev) => ({
      ...prev,
      payments: [
        ...prev.payments,
        {
          id: `PM-${String(prev.payments.length + 1).padStart(3, "0")}`,
          amount,
          method,
          reference,
          at: new Date().toISOString(),
        },
      ],
    }));
    showNotice(t.payment.recorded);
  };

  const advance = (stage: OrderStage) => {
    setOrder((prev) => {
      const nextIndex = ORDER_STAGES.indexOf(stage);
      if (nextIndex !== ORDER_STAGES.indexOf(prev.currentStage) + 1)
        return prev;
      return {
        ...prev,
        currentStage: stage,
        stageTimes: { ...prev.stageTimes, [stage]: new Date().toISOString() },
      };
    });
    showNotice(t.timeline.advanced);
  };

  return (
    <>
      <PatientHeader
        order={order}
        balance={balance}
        onCollectPayment={() => setPayOpen(true)}
      />

      <div className="grid gap-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)]">
        <OrderTimeline order={order} onAdvance={advance} />
        <PaymentReceipt order={order} />
      </div>

      <PaymentModal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        balance={balance}
        onConfirm={recordPayment}
      />

      <AnimatePresence>
        {notice && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.24 }}
            className="bg-ink text-paper fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2.5 px-5 py-3 text-[14px] shadow-[0_18px_40px_-24px_rgba(42,33,26,0.8)]"
          >
            <IconCheck width={16} height={16} />
            {notice}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
