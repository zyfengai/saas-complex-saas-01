import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { I18nProvider } from "@/lib/i18n"
import { AuthProvider, useAuth, ROLE_MODULES } from "@/lib/auth"
import { SystemGate } from "@/screens/SystemGate"
import { UserGate } from "@/screens/UserGate"
import { LockedGate } from "@/screens/LockedGate"
import { Shell } from "@/layout/Shell"
import { Registry } from "@/pages/Registry"
import { Results } from "@/pages/Results"
import { Finance } from "@/pages/Finance"
import { Labels } from "@/pages/Labels"
import { Placeholder } from "@/pages/Placeholder"
import { Settings } from "@/pages/Settings"
import { IconTestTube, IconCard } from "@/icons"

function Gate() {
  const { phase, currentUser } = useAuth()

  if (phase === "boot") {
    return <div className="min-h-screen bg-paper" />
  }
  if (phase === "system") return <SystemGate />
  if (phase === "user") return <UserGate />
  if (phase === "locked") return <LockedGate />

  const modules = currentUser ? ROLE_MODULES[currentUser.role] : []
  const firstModule = modules[0] ?? "registry"

  return (
    <Routes>
      <Route path="/" element={<Shell />}>
        <Route index element={<Navigate to={`/${firstModule}`} replace />} />
        <Route
          path="registry"
          element={modules.includes("registry") ? <Registry /> : <Navigate to={`/${firstModule}`} replace />}
        />
        <Route
          path="tests"
          element={
            modules.includes("tests") ? (
              <Placeholder titleKey="navTests" icon={IconTestTube} />
            ) : (
              <Navigate to={`/${firstModule}`} replace />
            )
          }
        />
        <Route
          path="results"
          element={modules.includes("results") ? <Results /> : <Navigate to={`/${firstModule}`} replace />}
        />
        <Route
          path="payments"
          element={
            modules.includes("payments") ? (
              <Placeholder titleKey="navPayments" icon={IconCard} />
            ) : (
              <Navigate to={`/${firstModule}`} replace />
            )
          }
        />
        <Route
          path="finance"
          element={
            modules.includes("finance") ? <Finance /> : <Navigate to={`/${firstModule}`} replace />
          }
        />
        <Route
          path="labels"
          element={modules.includes("labels") ? <Labels /> : <Navigate to={`/${firstModule}`} replace />}
        />
        <Route
          path="settings"
          element={modules.includes("settings") ? <Settings /> : <Navigate to={`/${firstModule}`} replace />}
        />
        <Route path="*" element={<Navigate to={`/${firstModule}`} replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <BrowserRouter>
          <Gate />
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  )
}
