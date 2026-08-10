// App shell: sidebar navigation (role-filtered), topbar with PIN state + language toggle.
import { NavLink, useNavigate } from 'react-router-dom';
import { useLang } from '../i18n/index.jsx';
import { useAuth } from '../store.jsx';

const NAV = [
  { to: '/', key: 'dashboard', icon: '▦', roles: ['admin', 'subadmin', 'technician', 'doctor', 'worker'] },
  { to: '/patients', key: 'patients', icon: '⚕', roles: ['admin', 'subadmin', 'worker'] },
  { to: '/results', key: 'results', icon: '✚', roles: ['admin', 'subadmin', 'technician', 'doctor', 'worker'] },
  { to: '/tests', key: 'testsCatalog', icon: '⚗', roles: ['admin', 'subadmin', 'worker'] },
  { to: '/suppliers', key: 'suppliers', icon: '⇄', roles: ['admin', 'subadmin', 'worker'] },
  { to: '/finance', key: 'finance', icon: '◫', roles: ['admin', 'subadmin'] },
  { to: '/labels', key: 'labels', icon: '⌗', roles: ['admin', 'subadmin', 'worker', 'technician'] },
  { to: '/templates', key: 'templates', icon: '▤', roles: ['admin', 'subadmin', 'technician', 'doctor', 'worker'] },
  { to: '/audit', key: 'audit', icon: '☰', roles: ['admin'] },
  { to: '/settings', key: 'settings', icon: '⚙', roles: ['admin'] }
];

export default function Layout({ children }) {
  const { t, lang, setLang } = useLang();
  const { user, logout, pinSecondsLeft, pinFresh, setPinModalOpen } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex">
      <aside className="no-print w-56 shrink-0 bg-pine-900 text-pine-100 flex flex-col">
        <div className="px-5 py-5 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-pine-600 flex items-center justify-center text-white font-bold">P</div>
            <div>
              <div className="font-semibold text-white text-sm leading-tight">{t('appName')}</div>
              <div className="text-[10px] text-pine-100/60 tracking-wide">PIONEER LIS</div>
            </div>
          </div>
        </div>
        <nav className="flex-1 py-3 px-2 space-y-0.5">
          {NAV.filter((n) => n.roles.includes(user.role)).map((n) => (
            <NavLink
              key={n.to} to={n.to} end={n.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition ${
                  isActive ? 'bg-pine-700 text-white font-semibold' : 'text-pine-100/75 hover:bg-white/5 hover:text-white'}`
              }
            >
              <span className="w-4 text-center opacity-80">{n.icon}</span>{t(n.key)}
            </NavLink>
          ))}
        </nav>
        <div className="px-4 py-4 border-t border-white/10 text-xs text-pine-100/70">
          <div className="font-semibold text-white/90">{user.display_name}</div>
          <div className="capitalize">{user.role}</div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print h-14 bg-white border-b border-stone-200 flex items-center gap-3 px-5">
          <div className="flex-1" />
          <button
            onClick={() => !pinFresh && setPinModalOpen(true)}
            className={`badge ${pinFresh ? 'st-completed' : 'st-pending'} cursor-pointer`}
            title={pinFresh ? t('pinFresh') : t('pinExpired')}
          >
            <span className="dot" />
            {pinFresh ? `${t('pinFresh')} · ${Math.floor(pinSecondsLeft / 60)}:${String(pinSecondsLeft % 60).padStart(2, '0')}` : t('pin')}
          </button>
          <button onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} className="btn btn-ghost !py-1.5 !px-3 text-xs">
            {t('langToggle')}
          </button>
          <button onClick={async () => { await logout(); navigate('/login'); }} className="btn btn-ghost !py-1.5 !px-3 text-xs">
            {t('logout')}
          </button>
        </header>
        <main className="flex-1 p-6 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
