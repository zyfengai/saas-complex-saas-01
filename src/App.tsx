import { useState } from "react";
import { AuthProvider, useAuth } from "@/auth/AuthContext";
import { ReceiptTemplatePanel } from "@/components/ReceiptTemplatePanel";
import { SecurityPanel } from "@/components/SecurityPanel";
import { TabNav, type TabKey } from "@/components/TabNav";
import { TopBar } from "@/components/TopBar";
import { useReceiptConfig } from "@/data/receiptConfig";
import { I18nProvider, useI18n } from "@/i18n";
import { LockOverlay } from "@/screens/LockOverlay";
import { OrderRecord } from "@/screens/OrderRecord";
import { Patients } from "@/screens/Patients";
import { PinGate } from "@/screens/PinGate";
import { Placeholder } from "@/screens/Placeholder";
import { Reports } from "@/screens/Reports";
import { Results } from "@/screens/Results";
import { Settlements } from "@/screens/Settlements";
import { SystemGate } from "@/screens/SystemGate";

function Workspace() {
  const { t } = useI18n();
  const [tab, setTab] = useState<TabKey>("orders");
  const [securityOpen, setSecurityOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);
  const { config, patch, reset } = useReceiptConfig();

  return (
    <div className="relative z-10 flex min-h-screen flex-col">
      <TopBar
        onOpenSecurity={() => setSecurityOpen(true)}
        onOpenReceiptTemplate={() => setTemplateOpen(true)}
      />
      <TabNav active={tab} onChange={setTab} />

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-5 md:px-10">
        {tab === "orders" ? (
          <OrderRecord />
        ) : tab === "patients" ? (
          <Patients />
        ) : tab === "results" ? (
          <Results />
        ) : tab === "settlements" ? (
          <Settlements />
        ) : tab === "reports" ? (
          <Reports />
        ) : (
          <Placeholder key={tab} title={t.nav[tab]} />
        )}
      </main>

      <SecurityPanel
        open={securityOpen}
        onClose={() => setSecurityOpen(false)}
      />

      <ReceiptTemplatePanel
        open={templateOpen}
        onClose={() => setTemplateOpen(false)}
        config={config}
        patch={patch}
        reset={reset}
      />
    </div>
  );
}

function Gate() {
  const { phase } = useAuth();

  if (phase === "system") return <SystemGate />;
  if (phase === "pin") return <PinGate />;

  return (
    <>
      <Workspace />
      {phase === "locked" && <LockOverlay />}
    </>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <div className="paper-grain" aria-hidden="true" />
        <Gate />
      </AuthProvider>
    </I18nProvider>
  );
}
