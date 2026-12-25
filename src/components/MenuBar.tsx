import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Wifi, WifiOff, Zap } from 'lucide-react';
import { windowTitles, portfolio, resolveAssetUrl, type ThemeMode } from '../data/portfolio';
import type { ThemePreference } from '../types/settings';
import type { WindowId } from '../types/window';
import type { PowerState } from './SystemPowerOverlay';

interface NetworkInformationLike {
  readonly effectiveType?: string;
  readonly downlink?: number;
  readonly rtt?: number;
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
}

interface NavigatorWithConnection extends Navigator {
  readonly connection?: NetworkInformationLike;
}

interface BatteryManagerLike {
  readonly level: number;
  readonly charging: boolean;
  readonly chargingTime: number;
  readonly dischargingTime: number;
  addEventListener: (
    type: 'levelchange' | 'chargingchange' | 'chargingtimechange' | 'dischargingtimechange',
    listener: () => void,
  ) => void;
  removeEventListener: (
    type: 'levelchange' | 'chargingchange' | 'chargingtimechange' | 'dischargingtimechange',
    listener: () => void,
  ) => void;
}

interface NavigatorWithBattery extends Navigator {
  getBattery?: () => Promise<BatteryManagerLike>;
}

interface BatterySnapshot {
  level: number;
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
}

function formatNetworkMeta(conn: NetworkInformationLike | undefined): string | null {
  if (!conn) return null;
  const parts: string[] = [];
  if (typeof conn.effectiveType === 'string' && conn.effectiveType.trim().length > 0) {
    parts.push(conn.effectiveType.trim().toUpperCase());
  }
  if (typeof conn.downlink === 'number' && Number.isFinite(conn.downlink) && conn.downlink > 0) {
    parts.push(`${conn.downlink} Mbps`);
  }
  if (typeof conn.rtt === 'number' && Number.isFinite(conn.rtt) && conn.rtt > 0) {
    parts.push(`${Math.round(conn.rtt)} ms`);
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

function formatBatteryDuration(seconds: number): string | null {
  if (!Number.isFinite(seconds) || seconds <= 0) return null;
  const totalMinutes = Math.round(seconds / 60);
  if (totalMinutes <= 0) return null;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
}

interface MenuBarProps {
  theme: ThemeMode;
  themeMode: ThemePreference;
  forceLightInk?: boolean;
  onToggleTheme: () => void;
  onEnableAutoTheme: () => void;
  onOpenSpotlight: () => void;
  onOpenMissionControl: () => void;
  onOpenSummary: () => void;
  activeWindowId: WindowId | null;
  isHidden?: boolean;
  onMenuOpenChange?: (isOpen: boolean) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenWindow: (id: WindowId) => void;
  onCloseActiveWindow: () => void;
  onMinimizeAll: () => void;
  onRestoreAll: () => void;
  onResetLayout: () => void;
  onResetFolderPositions?: () => void;
  onDownloadCV: () => void;
  onCopyEmail: () => void;
  onForceQuitActive: () => void;
  onRequestPower: (
    next: Extract<PowerState, 'confirm-sleep' | 'confirm-restart' | 'confirm-shutdown'>,
  ) => void;
  onShowToast?: (message: string) => void;
}

type DropdownKey = 'logo' | 'file' | 'view' | 'studio' | 'wifi' | 'battery' | 'control' | null;

function formatClock(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/**
 * Original solid geometric brand mark (NOT an Apple logo).
 */
function BrandMark({ forceLightInk = false }: { forceLightInk?: boolean }) {
  return (
    <svg
      viewBox="0 0 18 18"
      shapeRendering="geometricPrecision"
      className="h-[14px] w-[14px]"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M9 1.3 15.6 5.1v7.8L9 16.7l-6.6-3.8V5.1L9 1.3Z"
        fill="currentColor"
        fillOpacity="0.92"
      />
      <path
        d="M9 4.9 12.6 7v4L9 13.1 5.4 11V7L9 4.9Z"
        className={
          forceLightInk ? 'fill-[#0a0f1c]/85' : 'fill-white/85 dark:fill-[#0a0f1c]/85'
        }
      />
      <circle cx="9" cy="9" r="1.4" fill="currentColor" />
    </svg>
  );
}

/** Modern macOS-styled Wi-Fi status icon (17×14, optional disconnected slash). */
function WifiIcon({ off = false }: { off?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 20"
      shapeRendering="geometricPrecision"
      className={`h-[14px] w-[17px] ${off ? 'opacity-55' : ''}`}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M1.74 7.99A13.4 13.4 0 0 1 22.26 7.99"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M4.95 10.69A9.2 9.2 0 0 1 19.05 10.69"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M8.17 13.39A5 5 0 0 1 15.83 13.39"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="12" cy="16.6" r="1.65" fill="currentColor" />
      {off && (
        <path
          d="M4 17.5 20 2.5"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/** Modern macOS-styled Battery status icon (25×13, proportional live charge bar + bolt). */
function BatteryIcon({ battery }: { battery: BatterySnapshot | null }) {
  const isCharging = battery?.charging ?? false;
  const isLow = battery !== null && battery.level <= 0.2 && !battery.charging;
  const barWidth =
    battery === null
      ? 15.5
      : battery.level <= 0
        ? 0
        : Math.max(1.8, Math.min(18.8, battery.level * 18.8));
  const fillColor = isLow ? '#ef4444' : isCharging ? '#10b981' : 'currentColor';

  return (
    <svg
      viewBox="0 0 28 14"
      shapeRendering="geometricPrecision"
      className="h-[13px] w-[25px]"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="0.8"
        y="1"
        width="23.2"
        height="12"
        rx="3.2"
        stroke="currentColor"
        strokeOpacity="0.6"
        strokeWidth="1.25"
      />
      {barWidth > 0 && (
        <rect
          x="3"
          y="3.1"
          width={Number(barWidth.toFixed(2))}
          height="7.8"
          rx="1.8"
          fill={fillColor}
        />
      )}
      {isCharging && (
        <path
          d="M13.6 2.8 9.9 7.6h2.7l-.9 3.6 3.7-4.8h-2.7l.9-3.6Z"
          fill="#ffffff"
          stroke="rgba(15, 23, 42, 0.32)"
          strokeWidth="0.6"
          strokeLinejoin="round"
        />
      )}
      <path
        d="M25.2 4.8v4.4a1.3 1.3 0 0 0 1.3-1.3V6.1a1.3 1.3 0 0 0-1.3-1.3Z"
        fill="currentColor"
        fillOpacity="0.5"
      />
    </svg>
  );
}

/** Modern macOS-styled Sound icon (solid speaker cone + clean waves / slash). */
function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg
      viewBox="0 0 18 16"
      shapeRendering="geometricPrecision"
      className="h-[13.5px] w-[15px]"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2.4 5.9h2.5L8.6 2.8c.45-.37 1.1-.05 1.1.54v9.32c0 .59-.65.91-1.1.54L4.9 10.1H2.4c-.55 0-1-.45-1-1V6.9c0-.55.45-1 1-1Z"
        fill="currentColor"
      />
      {muted ? (
        <path
          d="M12.2 5.6 16 9.4M16 5.6 12.2 9.4"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
        />
      ) : (
        <>
          <path
            d="M12.2 5.4c1 .95 1 4.25 0 5.2"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M14.4 3.4c2.15 2.05 2.15 7.15 0 9.2"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

/** Crisp 16×16 solid Moon / bold Sun theme toggle icon matching macOS Menu Bar weight. */
function ThemeGlyph({ theme }: { theme: ThemeMode }) {
  if (theme === 'light') {
    return (
      <svg
        viewBox="0 0 24 24"
        shapeRendering="geometricPrecision"
        className="h-4 w-4"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M20.354 15.354A9 9 0 0 1 8.646 3.646 9.003 9.003 0 0 0 12 21a9.003 9.003 0 0 0 8.354-5.646Z"
          fill="currentColor"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      shapeRendering="geometricPrecision"
      className="h-4 w-4"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4.5" fill="currentColor" />
      <path
        d="M12 2.4v2.3M12 19.3v2.3M2.4 12h2.3M19.3 12h2.3M5.21 5.21l1.63 1.63M17.16 17.16l1.63 1.63M18.79 5.21l-1.63 1.63M6.84 17.16l-1.63 1.63"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Spotlight-style crisp Search icon with heavier rounded stroke. */
function SearchIcon() {
  return (
    <svg
      viewBox="0 0 18 18"
      shapeRendering="geometricPrecision"
      className="h-[13.5px] w-[13.5px]"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="7.7" cy="7.7" r="4.9" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M11.6 11.6 15.6 15.6"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Minimal macOS Mission Control overview icon (3 balanced spaces panes). */
function MissionControlIcon() {
  return (
    <svg
      viewBox="0 0 20 16"
      shapeRendering="geometricPrecision"
      className="h-[13.5px] w-[16.5px]"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="1.5"
        y="2"
        width="10.2"
        height="7.4"
        rx="1.6"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect
        x="13.8"
        y="2"
        width="4.7"
        height="4.4"
        rx="1.2"
        fill="currentColor"
        fillOpacity="0.88"
      />
      <rect
        x="13.8"
        y="8.4"
        width="4.7"
        height="5.6"
        rx="1.2"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <rect
        x="1.5"
        y="11.2"
        width="10.2"
        height="2.8"
        rx="1.2"
        fill="currentColor"
        fillOpacity="0.82"
      />
    </svg>
  );
}

/** Iconic macOS Control Center two-track pill toggle switches icon. */
function ControlCenterIcon() {
  return (
    <svg
      viewBox="0 0 18 16"
      shapeRendering="geometricPrecision"
      className="h-[13.5px] w-[15.5px]"
      fill="none"
      aria-hidden="true"
    >
      {/* Top toggle pill: solid knob right */}
      <rect
        x="1.2"
        y="1.6"
        width="15.6"
        height="5.4"
        rx="2.7"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <circle cx="14.1" cy="4.3" r="1.95" fill="currentColor" />

      {/* Bottom toggle pill: solid knob left */}
      <rect
        x="1.2"
        y="9"
        width="15.6"
        height="5.4"
        rx="2.7"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <circle cx="3.9" cy="11.7" r="1.95" fill="currentColor" />
    </svg>
  );
}

export function MenuBar({
  theme,
  themeMode,
  forceLightInk = false,
  onToggleTheme,
  onEnableAutoTheme,
  onOpenSpotlight,
  onOpenMissionControl,
  onOpenSummary,
  activeWindowId,
  isHidden = false,
  onMenuOpenChange,
  isMuted,
  onToggleMute,
  onOpenWindow,
  onCloseActiveWindow,
  onMinimizeAll,
  onRestoreAll,
  onResetLayout,
  onResetFolderPositions,
  onDownloadCV,
  onCopyEmail,
  onForceQuitActive,
  onRequestPower,
  onShowToast,
}: MenuBarProps) {
  const [now, setNow] = useState(() => new Date());
  const [openMenu, setOpenMenu] = useState<DropdownKey>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [wifiEnabled, setWifiEnabled] = useState(true);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [netMeta, setNetMeta] = useState<string | null>(() => {
    if (typeof navigator === 'undefined') return null;
    return formatNetworkMeta((navigator as NavigatorWithConnection).connection);
  });
  const [linkCopied, setLinkCopied] = useState(false);
  const [battery, setBattery] = useState<BatterySnapshot | null>(null);
  const barRef = useRef<HTMLElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const interval = window.setInterval(tick, 15000);
    return () => window.clearInterval(interval);
  }, []);

  // Track real online/offline status & optional Network Information API metadata.
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const conn = (navigator as NavigatorWithConnection).connection;
    const handleConnChange = () => setNetMeta(formatNetworkMeta(conn));
    if (conn) {
      handleConnChange();
      conn.addEventListener?.('change', handleConnChange);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      conn?.removeEventListener?.('change', handleConnChange);
    };
  }, []);

  // Read live visitor battery via Battery Status API (Chromium over HTTPS / localhost).
  useEffect(() => {
    const nav = navigator as NavigatorWithBattery;
    if (typeof nav.getBattery !== 'function') return;

    let active = true;
    let manager: BatteryManagerLike | null = null;

    const syncSnapshot = () => {
      if (!active || !manager) return;
      setBattery({
        level: Math.max(0, Math.min(1, manager.level)),
        charging: Boolean(manager.charging),
        chargingTime: manager.chargingTime,
        dischargingTime: manager.dischargingTime,
      });
    };

    nav
      .getBattery()
      .then((bm) => {
        if (!active) return;
        manager = bm;
        syncSnapshot();
        bm.addEventListener('levelchange', syncSnapshot);
        bm.addEventListener('chargingchange', syncSnapshot);
        bm.addEventListener('chargingtimechange', syncSnapshot);
        bm.addEventListener('dischargingtimechange', syncSnapshot);
      })
      .catch(() => {
        if (active) setBattery(null);
      });

    return () => {
      active = false;
      if (manager) {
        manager.removeEventListener('levelchange', syncSnapshot);
        manager.removeEventListener('chargingchange', syncSnapshot);
        manager.removeEventListener('chargingtimechange', syncSnapshot);
        manager.removeEventListener('dischargingtimechange', syncSnapshot);
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!openMenu) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (barRef.current && !barRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setOpenMenu(null);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  useEffect(() => {
    onMenuOpenChange?.(openMenu !== null);
  }, [openMenu, onMenuOpenChange]);

  useEffect(() => {
    if (isHidden && openMenu !== null) {
      setOpenMenu(null);
    }
  }, [isHidden, openMenu]);

  const toggleMenu = (key: DropdownKey) => {
    setOpenMenu((prev) => (prev === key ? null : key));
  };

  const runAction = (action: () => void) => {
    setOpenMenu(null);
    action();
  };

  const handleForceQuit = () => {
    if (activeWindowId) {
      onForceQuitActive();
      return;
    }
    onShowToast?.('No windows are currently open.');
  };

  const handleCopyPortfolioLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      onShowToast?.('Portfolio link copied.');
    } catch {
      onShowToast?.(`Link: ${url}`);
    }
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setLinkCopied(false);
      copyTimerRef.current = null;
    }, 1500);
  };

  const batteryPct =
    battery !== null ? Math.max(0, Math.min(100, Math.round(battery.level * 100))) : null;
  const batteryIsLow = battery !== null && battery.level <= 0.2 && !battery.charging;
  const batteryTitle =
    battery === null
      ? 'Battery status unavailable in this browser'
      : `Battery ${batteryPct}%${
          battery.charging
            ? batteryPct === 100
              ? ' · Fully Charged'
              : ' · Charging'
            : ''
        }`;
  const batteryEstimate =
    battery === null
      ? null
      : battery.charging && batteryPct !== null && batteryPct < 100
        ? (() => {
            const d = formatBatteryDuration(battery.chargingTime);
            return d ? `${d} until full` : null;
          })()
        : !battery.charging
          ? (() => {
              const d = formatBatteryDuration(battery.dischargingTime);
              return d ? `${d} remaining` : null;
            })()
          : null;

  const mobilePopoverClass =
    'liquid-glass-popover animate-overlay-in fixed top-9 right-2 max-w-[calc(100vw-16px)] rounded-2xl p-3 text-[12px] text-slate-900 sm:absolute sm:top-full sm:right-0 sm:mt-1.5 dark:text-slate-100';

  const menuBtnClass = (active = false) =>
    `rounded-md px-2 py-0.5 text-[12px] font-medium transition-colors duration-150 ${
      forceLightInk
        ? active
          ? 'bg-white/18 text-white'
          : 'text-white/90 hover:bg-white/12 hover:text-white'
        : active
          ? 'bg-slate-900/12 text-slate-950 dark:bg-white/16 dark:text-white'
          : 'text-slate-800/90 hover:bg-slate-900/8 hover:text-slate-950 dark:text-slate-200/90 dark:hover:bg-white/12 dark:hover:text-white'
    }`;

  const statusBtnClass = (active = false) =>
    `flex h-6 min-w-[26px] items-center justify-center rounded-md px-1 transition-colors duration-150 ${
      forceLightInk
        ? active
          ? 'bg-white/18 text-white'
          : 'text-white/90 hover:bg-white/12 hover:text-white'
        : active
          ? 'bg-slate-900/12 text-slate-950 dark:bg-white/16 dark:text-white'
          : 'text-slate-800/90 hover:bg-slate-900/8 hover:text-slate-950 dark:text-slate-100/90 dark:hover:bg-white/12 dark:hover:text-white'
    }`;

  const dropdownPanelClass =
    'liquid-glass-popover animate-overlay-in absolute top-full mt-1.5 min-w-[205px] rounded-xl p-1.5 text-[12px] text-slate-800 dark:text-slate-200';

  const dropdownItemClass =
    'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition-colors hover:bg-sky-500/14 hover:text-slate-950 disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-white/14 dark:hover:text-white';

  return (
    <header
      ref={barRef}
      data-light-ink={forceLightInk ? 'true' : undefined}
      style={{
        transform: isHidden ? 'translate3d(0, -100%, 0)' : 'translate3d(0, 0, 0)',
        opacity: isHidden ? 0 : 1,
      }}
      className={`liquid-glass-bar fixed inset-x-0 top-0 z-[1000] flex h-8 items-center justify-between px-3 text-[12px] select-none transition-[transform,opacity] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:px-4 ${
        forceLightInk ? 'text-white/95' : 'text-slate-900 dark:text-slate-100'
      } ${isHidden ? 'pointer-events-none' : 'pointer-events-auto'}`}
    >
      {/* Left: Interactive Logo system menu + Menu items */}
      <div className="relative flex min-w-0 items-center gap-0.5 md:gap-1">
        <div className="relative mr-1 shrink-0">
          <button
            type="button"
            onClick={() => toggleMenu('logo')}
            title="System menu"
            aria-label="System menu"
            aria-expanded={openMenu === 'logo'}
            aria-haspopup="menu"
            className={`flex h-6 w-7 items-center justify-center rounded-md transition-colors ${
              forceLightInk
                ? openMenu === 'logo'
                  ? 'bg-white/20 text-white'
                  : 'text-white/95 hover:bg-white/14'
                : openMenu === 'logo'
                  ? 'bg-slate-900/14 text-slate-950 dark:bg-white/18 dark:text-white'
                  : 'text-slate-900 hover:bg-slate-900/10 dark:text-slate-100 dark:hover:bg-white/12'
            }`}
          >
            {logoFailed ? (
              <BrandMark forceLightInk={forceLightInk} />
            ) : (
              <img
                src={resolveAssetUrl('images/logo.png')}
                alt=""
                aria-hidden="true"
                draggable={false}
                onError={() => setLogoFailed(true)}
                className={`h-[18px] w-[18px] shrink-0 rounded-full object-contain ${
                  forceLightInk
                    ? 'ring-1 ring-white/30'
                    : 'ring-1 ring-slate-900/10 dark:ring-white/30'
                }`}
              />
            )}
          </button>

          {openMenu === 'logo' && (
            <div
              role="menu"
              aria-label="System actions"
              className="liquid-glass-popover animate-overlay-in fixed top-9 left-2 w-[236px] max-w-[calc(100vw-16px)] rounded-xl p-1.5 text-[12.5px] text-slate-800 sm:absolute sm:top-full sm:left-0 sm:mt-1.5 dark:text-slate-200"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => runAction(() => onOpenWindow('about'))}
                className={dropdownItemClass}
              >
                <span>About Me</span>
              </button>

              <div className="my-1 h-px bg-slate-900/10 dark:bg-white/10" />

              <button
                type="button"
                role="menuitem"
                onClick={() => runAction(() => onOpenWindow('settings'))}
                className={dropdownItemClass}
              >
                <span>System Settings...</span>
              </button>

              <div className="my-1 h-px bg-slate-900/10 dark:bg-white/10" />

              <button
                type="button"
                role="menuitem"
                onClick={() => runAction(handleForceQuit)}
                className={dropdownItemClass}
              >
                <span className="truncate">
                  {activeWindowId
                    ? `Force Quit ${windowTitles[activeWindowId]}`
                    : 'Force Quit'}
                </span>
              </button>

              <div className="my-1 h-px bg-slate-900/10 dark:bg-white/10" />

              <button
                type="button"
                role="menuitem"
                onClick={() => runAction(() => onRequestPower('confirm-sleep'))}
                className={dropdownItemClass}
              >
                <span>Sleep</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => runAction(() => onRequestPower('confirm-restart'))}
                className={dropdownItemClass}
              >
                <span>Restart...</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => runAction(() => onRequestPower('confirm-shutdown'))}
                className={dropdownItemClass}
              >
                <span>Shut Down...</span>
              </button>
            </div>
          )}
        </div>

        {/* Compact mobile label */}
        <span
          className={`truncate text-[11px] font-semibold tracking-[0.15em] uppercase md:hidden ${
            forceLightInk ? 'text-white/95' : 'text-slate-900 dark:text-slate-100'
          }`}
        >
          {portfolio.name}
        </span>

        {/* Desktop menu links */}
        <nav className="hidden items-center gap-0.5 md:flex" aria-label="Desktop Menu">
          {/* File */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu('file')}
              className={menuBtnClass(openMenu === 'file')}
            >
              File
            </button>
            {openMenu === 'file' && (
              <div className={`${dropdownPanelClass} left-0`}>
                <button
                  type="button"
                  onClick={() => runAction(() => onOpenWindow('about'))}
                  className={dropdownItemClass}
                >
                  <span>About Me</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAction(() => onOpenWindow('projects'))}
                  className={dropdownItemClass}
                >
                  <span>Open Projects</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAction(() => onOpenWindow('gallery'))}
                  className={dropdownItemClass}
                >
                  <span>Open Gallery</span>
                </button>
                <div className="my-1 h-px bg-slate-900/10 dark:bg-white/10" />
                <button
                  type="button"
                  disabled={!activeWindowId}
                  onClick={() => runAction(onCloseActiveWindow)}
                  className={dropdownItemClass}
                >
                  <span>Close Active Window</span>
                </button>
              </div>
            )}
          </div>

          {/* View */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu('view')}
              className={menuBtnClass(openMenu === 'view')}
            >
              View
            </button>
            {openMenu === 'view' && (
              <div className={`${dropdownPanelClass} left-0`}>
                <button
                  type="button"
                  onClick={() => runAction(onMinimizeAll)}
                  className={dropdownItemClass}
                >
                  <span>Show Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAction(onRestoreAll)}
                  className={dropdownItemClass}
                >
                  <span>Restore Open Windows</span>
                </button>
                <div className="my-1 h-px bg-slate-900/10 dark:bg-white/10" />
                <button
                  type="button"
                  onClick={() => runAction(onToggleTheme)}
                  className={dropdownItemClass}
                >
                  <span>Switch to {theme === 'light' ? 'Dark' : 'Light'} Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAction(onResetLayout)}
                  className={dropdownItemClass}
                >
                  <span>Reset Window Positions</span>
                </button>
                {onResetFolderPositions && (
                  <button
                    type="button"
                    onClick={() => runAction(onResetFolderPositions)}
                    className={dropdownItemClass}
                  >
                    <span>Reset Folder Positions</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => runAction(() => onOpenWindow('projects'))}
            className={menuBtnClass(activeWindowId === 'projects')}
          >
            Projects
          </button>

          {/* Studio */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu('studio')}
              className={menuBtnClass(openMenu === 'studio')}
            >
              Studio
            </button>
            {openMenu === 'studio' && (
              <div className={`${dropdownPanelClass} left-0`}>
                <button
                  type="button"
                  onClick={() => runAction(onDownloadCV)}
                  className={dropdownItemClass}
                >
                  <span>Download CV</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAction(onCopyEmail)}
                  className={dropdownItemClass}
                >
                  <span>Copy Email</span>
                </button>
                <div className="my-1 h-px bg-slate-900/10 dark:bg-white/10" />
                <button
                  type="button"
                  onClick={() => runAction(() => onOpenWindow('terminal'))}
                  className={dropdownItemClass}
                >
                  <span>Open Terminal</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAction(() => onOpenWindow('academics'))}
                  className={dropdownItemClass}
                >
                  <span>Open Academics</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAction(() => onOpenWindow('settings'))}
                  className={dropdownItemClass}
                >
                  <span>Open Settings...</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => runAction(() => onOpenWindow('about'))}
            className={menuBtnClass(activeWindowId === 'about')}
          >
            About
          </button>

          <button
            type="button"
            onClick={() => runAction(() => onOpenWindow('contact'))}
            className={menuBtnClass(activeWindowId === 'contact')}
          >
            Contact
          </button>

          <button
            type="button"
            onClick={() => runAction(onOpenSummary)}
            title="Open single-sheet Recruiter Summary (?view=summary)"
            className={`ml-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors duration-150 ${
              forceLightInk
                ? 'border-white/30 bg-white/[0.18] text-white hover:bg-white/[0.26]'
                : 'border-slate-900/20 bg-slate-900/[0.08] text-slate-900 hover:bg-slate-900/[0.15] dark:border-white/30 dark:bg-white/[0.18] dark:text-white dark:hover:bg-white/[0.26]'
            }`}
          >
            Summary
          </button>
        </nav>
      </div>

      {/* Center: Uppercase tracked title */}
      <div className="pointer-events-none absolute left-1/2 hidden -translate-x-1/2 items-center md:flex">
        <span
          className={`text-[11px] font-semibold tracking-[0.22em] whitespace-nowrap uppercase ${
            forceLightInk ? 'text-white/92' : 'text-slate-900/85 dark:text-slate-100/90'
          }`}
        >
          {portfolio.name} • Portfolio
        </span>
      </div>

      {/* Right: Optically aligned modern macOS status icons + live clock */}
      <div
        className={`relative flex shrink-0 items-center gap-1 sm:gap-2 ${
          forceLightInk ? 'text-white/95' : 'text-slate-800/90 dark:text-slate-100/90'
        }`}
      >
        {/* Interactive Wi-Fi status & popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleMenu('wifi')}
            aria-expanded={openMenu === 'wifi'}
            aria-haspopup="true"
            aria-label={
              !wifiEnabled
                ? 'Wi-Fi Off'
                : isOnline
                  ? "Wi-Fi Connected — Dikshit's Portfolio"
                  : 'Wi-Fi — No Internet Connection'
            }
            title={!wifiEnabled ? 'Wi-Fi Off' : isOnline ? 'Wi-Fi Connected' : 'Offline'}
            className={statusBtnClass(openMenu === 'wifi')}
          >
            <WifiIcon off={!wifiEnabled || !isOnline} />
          </button>

          {openMenu === 'wifi' && (
            <div className={`${mobilePopoverClass} w-[264px]`}>
              {/* Header row with cosmetic Wi-Fi toggle */}
              <div className="flex items-center justify-between border-b border-slate-900/10 pb-2.5 dark:border-white/10">
                <span className="text-[13px] font-semibold text-slate-900 dark:text-white">
                  Wi-Fi
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={wifiEnabled}
                  aria-label="Toggle Wi-Fi"
                  onClick={() => setWifiEnabled((prev) => !prev)}
                  className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${
                    wifiEnabled
                      ? 'accent-btn border-transparent'
                      : 'border-slate-900/15 bg-slate-900/15 dark:border-white/16 dark:bg-white/14'
                  }`}
                >
                  <span
                    className={`absolute top-[2px] left-[2px] h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
                      wifiEnabled ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {wifiEnabled ? (
                <div className="space-y-2.5 pt-2.5">
                  <div className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-900/10 bg-white/60 px-2.5 py-2 dark:border-white/10 dark:bg-white/[0.05]">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="accent-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-full border shadow-xs">
                        {isOnline ? (
                          <Wifi className="h-4 w-4" />
                        ) : (
                          <WifiOff className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-semibold text-slate-900 dark:text-white">
                          Dikshit&apos;s Portfolio
                        </p>
                        <p className="flex items-center gap-1.5 text-[10.5px] text-slate-600 dark:text-slate-300">
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              isOnline ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                          />
                          <span className="truncate">
                            {isOnline
                              ? 'Connected · Strong Connection'
                              : 'No Internet Connection'}
                          </span>
                        </p>
                      </div>
                    </div>
                    {isOnline && (
                      <Check
                        className="h-4 w-4 shrink-0 text-[var(--accent)]"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  {netMeta && isOnline && (
                    <div className="flex items-center justify-between rounded-lg border border-slate-900/8 bg-white/45 px-2.5 py-1.5 text-[10.5px] text-slate-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300">
                      <span className="font-medium">Link Info</span>
                      <span className="font-mono tabular-nums">{netMeta}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2.5 py-3 text-slate-600 dark:text-slate-300">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900/10 text-slate-500 dark:bg-white/10 dark:text-slate-400">
                    <WifiOff className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-slate-900 dark:text-white">
                      Wi-Fi Off
                    </p>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                      Toggle Wi-Fi on to reconnect.
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-2.5 border-t border-slate-900/10 pt-2 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => void handleCopyPortfolioLink()}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-900/10 bg-white/70 px-3 py-1.5 text-[11.5px] font-semibold text-slate-800 transition-colors hover:bg-white/95 dark:border-white/12 dark:bg-white/[0.07] dark:text-slate-100 dark:hover:bg-white/14"
                >
                  {linkCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-slate-500 dark:text-slate-300" />
                      <span>Copy Portfolio Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Interactive Live Battery status & popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleMenu('battery')}
            aria-expanded={openMenu === 'battery'}
            aria-haspopup="true"
            aria-label={batteryTitle}
            title={batteryTitle}
            className={statusBtnClass(openMenu === 'battery')}
          >
            <BatteryIcon battery={battery} />
          </button>

          {openMenu === 'battery' && (
            <div className={`${mobilePopoverClass} w-[256px]`}>
              {battery !== null && batteryPct !== null ? (
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[13px] font-semibold text-slate-900 dark:text-white">
                      Battery
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[14px] font-semibold text-slate-900 tabular-nums dark:text-white">
                      {battery.charging && (
                        <Zap className="h-3.5 w-3.5 fill-emerald-500 text-emerald-500" />
                      )}
                      {batteryPct}%
                    </span>
                  </div>

                  {/* Live proportional capsule progress meter */}
                  <div
                    role="progressbar"
                    aria-valuenow={batteryPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/12 dark:bg-white/14"
                  >
                    <div
                      style={{ width: `${batteryPct}%` }}
                      className={`h-full rounded-full ${
                        batteryIsLow
                          ? 'bg-rose-500'
                          : battery.charging
                            ? 'bg-emerald-500'
                            : 'bg-[var(--accent)]'
                      }`}
                    />
                  </div>

                  <div className="space-y-0.5 rounded-xl border border-slate-900/8 bg-white/55 px-2.5 py-2 dark:border-white/10 dark:bg-white/[0.04]">
                    <p className="text-[11.5px] font-medium text-slate-800 dark:text-slate-100">
                      {battery.charging && batteryPct === 100
                        ? 'Fully Charged'
                        : battery.charging
                          ? 'Power Source: Power Adapter (Charging)'
                          : 'Power Source: Battery'}
                    </p>
                    {batteryEstimate && (
                      <p className="text-[10.5px] text-slate-600 tabular-nums dark:text-slate-300">
                        {batteryEstimate}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <p className="text-[13px] font-semibold text-slate-900 dark:text-white">
                    Battery
                  </p>
                  <p className="text-[12px] leading-snug text-slate-700 dark:text-slate-200">
                    Live battery level isn&apos;t available in this browser.
                  </p>
                  <p className="text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                    Supported on Chrome, Brave &amp; Edge over HTTPS.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          title={isMuted ? 'Unmute audio' : 'Mute audio'}
          aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
          className={statusBtnClass(false)}
        >
          <SoundIcon muted={isMuted} />
        </button>

        {/* Accessible Light / Dark Mode Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
          aria-label={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
          className={`${statusBtnClass(false)} transition-transform duration-200 active:scale-90`}
        >
          <ThemeGlyph theme={theme} />
        </button>

        {/* Mission Control overview trigger */}
        <button
          type="button"
          onClick={() => runAction(onOpenMissionControl)}
          title="Mission Control (F3 / Alt+M)"
          aria-label="Mission Control"
          className={`${statusBtnClass(false)} hidden sm:flex`}
        >
          <MissionControlIcon />
        </button>

        {/* Spotlight Search trigger (⌘K / Ctrl+K) */}
        <button
          type="button"
          onClick={() => runAction(onOpenSpotlight)}
          title="Spotlight Search (⌘K / Ctrl+K)"
          aria-label="Spotlight Search"
          className={statusBtnClass(false)}
        >
          <SearchIcon />
        </button>

        {/* Control Center */}
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleMenu('control')}
            title="Control Center"
            aria-label="Control Center"
            className={statusBtnClass(openMenu === 'control')}
          >
            <ControlCenterIcon />
          </button>
          {openMenu === 'control' && (
            <div className={`${dropdownPanelClass} right-0 w-60 p-2.5`}>
              <p className="mb-2 px-1 text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
                Control Center
              </p>

              {/* Appearance toggle tile + compact Auto (IST) option */}
              <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-slate-900/10 bg-white/60 px-3 py-2 dark:border-white/12 dark:bg-white/[0.06]">
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-500 text-white shadow-sm dark:bg-sky-400 dark:text-slate-950">
                    <ThemeGlyph theme={theme} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-semibold text-slate-900 dark:text-white">
                      Appearance
                    </p>
                    <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                      {themeMode === 'auto'
                        ? `Auto · ${theme === 'light' ? 'Light' : 'Dark'}`
                        : theme === 'light'
                          ? 'Light Mode'
                          : 'Dark Mode'}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={onEnableAutoTheme}
                  title="Auto switch based on Bengaluru IST (6 AM–6 PM Light)"
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                    themeMode === 'auto'
                      ? 'accent-pill-active'
                      : 'border-slate-900/12 bg-white/70 text-slate-700 hover:bg-white/95 dark:border-white/15 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/20'
                  }`}
                >
                  Auto
                </button>
              </div>

              <div className="mb-2 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`flex flex-col items-start gap-1.5 rounded-xl border px-2.5 py-2 text-left text-[11px] font-medium transition-colors ${
                    isMuted
                      ? 'border-slate-900/10 bg-white/40 text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400'
                      : 'border-sky-500/35 bg-sky-500/14 text-sky-900 dark:border-sky-400/35 dark:bg-sky-400/18 dark:text-white'
                  }`}
                >
                  <SoundIcon muted={isMuted} />
                  <span>{isMuted ? 'Muted' : 'Sound On'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAction(onMinimizeAll)}
                  className="flex flex-col items-start gap-1.5 rounded-xl border border-slate-900/10 bg-white/55 px-2.5 py-2 text-left text-[11px] font-medium text-slate-800 transition-colors hover:bg-white/80 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/[0.12] dark:hover:text-white"
                >
                  <ControlCenterIcon />
                  <span>Desktop</span>
                </button>
              </div>

              <div className="rounded-xl border border-slate-900/8 bg-white/45 px-2.5 py-2 dark:border-white/10 dark:bg-white/[0.04]">
                <p className="text-[11px] font-semibold text-slate-900 dark:text-slate-200">
                  {portfolio.location}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {portfolio.availability}
                </p>
              </div>
            </div>
          )}
        </div>

        <time
          dateTime={now.toISOString()}
          className={`ml-0.5 pl-1 text-[11.5px] font-medium tracking-tight whitespace-nowrap tabular-nums ${
            forceLightInk ? 'text-white/95' : 'text-slate-900 dark:text-slate-100'
          }`}
        >
          {formatClock(now)}
        </time>
      </div>
    </header>
  );
}
