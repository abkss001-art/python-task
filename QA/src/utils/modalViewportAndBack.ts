import { useEffect, useRef, useState } from 'react';

// ============================================================================
// 1. Cross-Platform Body Scroll Lock (iOS Safari, Android Chrome, Desktop)
//    Uses a 90ms debounced unlock so switching between modals (e.g. Back from
//    AdminTeamModal -> AdminToolsModal) NEVER un-fixes body or jumps scroll!
// ============================================================================
let bodyLockCount = 0;
let isBodyCurrentlyLocked = false;
let unlockBodyTimer: number | null = null;
let savedScrollY = 0;
let prevHtmlOverflow = '';
let prevHtmlOverscrollY = '';
let prevBodyOverflow = '';
let prevBodyPosition = '';
let prevBodyTop = '';
let prevBodyLeft = '';
let prevBodyRight = '';
let prevBodyWidth = '';
let prevBodyOverscrollY = '';

function performBodyUnlockNow(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!isBodyCurrentlyLocked || bodyLockCount > 0) return;

  isBodyCurrentlyLocked = false;
  const html = document.documentElement;
  const body = document.body;

  html.style.overflow = prevHtmlOverflow;
  html.style.overscrollBehaviorY = prevHtmlOverscrollY;
  body.style.overflow = prevBodyOverflow;
  body.style.overscrollBehaviorY = prevBodyOverscrollY;
  body.style.position = prevBodyPosition;
  body.style.top = prevBodyTop;
  body.style.left = prevBodyLeft;
  body.style.right = prevBodyRight;
  body.style.width = prevBodyWidth;

  window.scrollTo(0, savedScrollY);
}

export function acquireBodyScrollLock(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  bodyLockCount += 1;

  // Cancel any pending unlock from a just-closed modal so modal-to-modal swaps stay rock-steady
  if (unlockBodyTimer !== null) {
    window.clearTimeout(unlockBodyTimer);
    unlockBodyTimer = null;
  }

  if (isBodyCurrentlyLocked) return;
  isBodyCurrentlyLocked = true;

  savedScrollY = window.scrollY || window.pageYOffset || 0;
  const html = document.documentElement;
  const body = document.body;

  prevHtmlOverflow = html.style.overflow;
  prevHtmlOverscrollY = html.style.overscrollBehaviorY;
  prevBodyOverflow = body.style.overflow;
  prevBodyPosition = body.style.position;
  prevBodyTop = body.style.top;
  prevBodyLeft = body.style.left;
  prevBodyRight = body.style.right;
  prevBodyWidth = body.style.width;
  prevBodyOverscrollY = body.style.overscrollBehaviorY;

  html.style.overflow = 'hidden';
  html.style.overscrollBehaviorY = 'none';
  body.style.overflow = 'hidden';
  body.style.overscrollBehaviorY = 'none';
  body.style.position = 'fixed';
  body.style.top = `-${savedScrollY}px`;
  body.style.left = '0';
  body.style.right = '0';
  body.style.width = '100%';
}

export function releaseBodyScrollLock(immediate = false): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (bodyLockCount <= 0) return;
  bodyLockCount -= 1;
  if (bodyLockCount !== 0) return;

  if (unlockBodyTimer !== null) {
    window.clearTimeout(unlockBodyTimer);
    unlockBodyTimer = null;
  }

  if (immediate) {
    performBodyUnlockNow();
    return;
  }

  // 90ms grace prevents background jump/reflow when one modal closes and another opens immediately
  unlockBodyTimer = window.setTimeout(() => {
    unlockBodyTimer = null;
    if (bodyLockCount === 0) {
      performBodyUnlockNow();
    }
  }, 90);
}

export function useBodyScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    acquireBodyScrollLock();
    return () => {
      releaseBodyScrollLock(false);
    };
  }, [active]);
}

// ============================================================================
// 2. Per-Level Native History Stack + Inner-Screen -> Home Guard + Home Exit
//    Strictly respects Chromium History Manipulation Intervention & iOS Safari:
//    - NEVER calls history.pushState() on page load before a real user gesture
//      (prevents Chromium from marking Entry 0 skippable on auto-restored views!).
//    - NEVER calls history.pushState() from popstate or a post-popstate timer.
//    - NEVER double-pushes exit-guard + layer within the same tap on Home.
//    - Every inner screen / modal navigates back cleanly toward Home; once on
//      Home, pressing Back lets the user exit (with double-Back toast if armed).
// ============================================================================
interface BackStackEntry {
  id: number;
  seq: number;
  attachedPopId: number | null;
  needsHistoryPush: boolean;
  invoke: () => void;
}

type ExitPromptListener = (visible: boolean) => void;

const backStack: BackStackEntry[] = [];
const exitPromptListeners = new Set<ExitPromptListener>();

let nextBackEntryId = 1;
let isInitialized = false;
let currentHistorySeq = 0;
let exitGuardSeq: number | null = null;
let suppressNextPopCount = 0;
let hasUserInteractedFallback = false;

let isPopTransitionActive = false;
let currentPopId = 0;
let popTransitionTimer: number | null = null;
let syncHistoryTimer: number | null = null;
let exitGuardArmTimer: number | null = null;

let exitPromptActive = false;
let exitPromptTimer: number | null = null;
const DEFAULT_EXIT_PROMPT_MS = 2500;
const EXIT_GUARD_ARM_DELAY_MS = 140;

function clearTimer(timer: number | null): null {
  if (timer !== null && typeof window !== 'undefined') {
    window.clearTimeout(timer);
  }
  return null;
}

/**
 * Checks authoritative browser user-activation state when available (Chromium, Safari 16.4+, Firefox)
 * so we NEVER poison Entry 0 with an un-activated pushState on page load or passive touch-scroll.
 */
function hasRealUserActivation(): boolean {
  if (typeof navigator !== 'undefined' && 'userActivation' in navigator) {
    const ua = (
      navigator as Navigator & {
        userActivation?: { hasBeenActive?: boolean; isActive?: boolean };
      }
    ).userActivation;
    if (ua && typeof ua.hasBeenActive === 'boolean') {
      return Boolean(ua.isActive || ua.hasBeenActive);
    }
  }
  return hasUserInteractedFallback;
}

function notifyExitPrompt(visible: boolean, durationMs = DEFAULT_EXIT_PROMPT_MS): void {
  exitPromptActive = visible;
  exitPromptTimer = clearTimer(exitPromptTimer);

  for (const listener of exitPromptListeners) {
    try {
      listener(visible);
    } catch {
      // ignore listener errors
    }
  }

  if (visible && typeof window !== 'undefined') {
    exitPromptTimer = window.setTimeout(() => {
      exitPromptTimer = null;
      exitPromptActive = false;
      for (const listener of exitPromptListeners) {
        try {
          listener(false);
        } catch {
          // ignore
        }
      }
    }, durationMs);
  }
}

function getBaseSeq(): number {
  return exitGuardSeq ?? 0;
}

function getExpectedTopSeq(): number {
  if (backStack.length > 0) {
    return backStack[backStack.length - 1].seq;
  }
  return getBaseSeq();
}

function pushManagedHistoryEntry(kind: 'exit-guard' | 'layer'): number {
  if (typeof window === 'undefined' || typeof window.history === 'undefined') {
    return currentHistorySeq;
  }
  const nextSeq = currentHistorySeq + 1;
  try {
    window.history.pushState(
      {
        __tzvApp: true,
        __tzvSeq: nextSeq,
        __tzvKind: kind,
        __tzvBackGuard: true
      },
      ''
    );
    currentHistorySeq = nextSeq;
  } catch {
    // ignore sandboxed history errors
  }
  return currentHistorySeq;
}

/**
 * Ensures any open inner screen / modal that mounted before user activation
 * (e.g. session-restored system on page reload) gets a real user-activated history
 * entry the instant the user actually interacts, without ever double-pushing.
 */
function flushPendingInnerScreenHistory(): void {
  if (backStack.length === 0) return;
  if (!hasRealUserActivation()) return;

  const hasPending = backStack.some((e) => e.needsHistoryPush);
  const strandedAtBase = currentHistorySeq === 0;
  if (!hasPending && !strandedAtBase) return;

  exitGuardArmTimer = clearTimer(exitGuardArmTimer);
  const pushedSeq = pushManagedHistoryEntry('layer');
  for (const entry of backStack) {
    if (entry.needsHistoryPush || entry.seq === 0) {
      entry.seq = pushedSeq;
      entry.needsHistoryPush = false;
    }
  }
}

function scheduleExitGuardOnHome(): void {
  if (typeof window === 'undefined' || typeof window.history === 'undefined') return;
  if (exitGuardSeq !== null) return;
  if (currentHistorySeq !== 0 || backStack.length > 0) return;
  if (!hasRealUserActivation()) return;

  exitGuardArmTimer = clearTimer(exitGuardArmTimer);
  // 140ms delay ensures a tap on Home that opens a System/Modal pushes ONLY that layer (zero double-push!)
  exitGuardArmTimer = window.setTimeout(() => {
    exitGuardArmTimer = null;
    if (
      exitGuardSeq === null &&
      currentHistorySeq === 0 &&
      backStack.length === 0 &&
      hasRealUserActivation()
    ) {
      exitGuardSeq = pushManagedHistoryEntry('exit-guard');
    }
  }, EXIT_GUARD_ARM_DELAY_MS);
}

function syncHistoryToStackNow(): void {
  if (typeof window === 'undefined' || typeof window.history === 'undefined') return;
  if (isPopTransitionActive) return;

  const targetSeq = getExpectedTopSeq();
  const delta = currentHistorySeq - targetSeq;
  if (delta > 0) {
    suppressNextPopCount += 1;
    try {
      window.history.go(-delta);
    } catch {
      suppressNextPopCount = Math.max(0, suppressNextPopCount - 1);
    }
  }
}

function scheduleHistorySync(): void {
  if (typeof window === 'undefined') return;
  syncHistoryTimer = clearTimer(syncHistoryTimer);
  // 80ms grace lets modal-to-modal forward transitions mount before collapsing excess history
  syncHistoryTimer = window.setTimeout(() => {
    syncHistoryTimer = null;
    syncHistoryToStackNow();
  }, 80);
}

function handlePointerDownEarly(): void {
  // Immediately end any popstate transition window or exit toast on touch start
  if (isPopTransitionActive) {
    isPopTransitionActive = false;
    popTransitionTimer = clearTimer(popTransitionTimer);
  }
  if (exitPromptActive) {
    notifyExitPrompt(false);
  }
}

function handleUserActivationGesture(): void {
  hasUserInteractedFallback = true;
  if (isPopTransitionActive) {
    isPopTransitionActive = false;
    popTransitionTimer = clearTimer(popTransitionTimer);
  }
  if (exitPromptActive) {
    notifyExitPrompt(false);
  }

  if (backStack.length > 0) {
    flushPendingInnerScreenHistory();
  } else {
    scheduleExitGuardOnHome();
  }
}

function handleWindowPopState(event: PopStateEvent): void {
  const state = (event?.state ?? window.history?.state) as
    | { __tzvApp?: boolean; __tzvSeq?: number; __tzvKind?: string }
    | null
    | undefined;
  const prevSeq = currentHistorySeq;
  const landedSeq =
    typeof state?.__tzvSeq === 'number' && Number.isFinite(state.__tzvSeq) ? state.__tzvSeq : 0;
  currentHistorySeq = landedSeq;

  if (landedSeq === 0) {
    exitGuardSeq = null;
  }

  if (suppressNextPopCount > 0) {
    suppressNextPopCount -= 1;
    return;
  }

  // Only intercept backwards navigation (ignore forward browser button)
  if (landedSeq > prevSeq) {
    return;
  }

  // Cancel any pending timers while we process this Back step
  syncHistoryTimer = clearTimer(syncHistoryTimer);
  exitGuardArmTimer = clearTimer(exitGuardArmTimer);

  if (backStack.length > 0) {
    isPopTransitionActive = true;
    currentPopId += 1;
    popTransitionTimer = clearTimer(popTransitionTimer);
    popTransitionTimer = window.setTimeout(() => {
      popTransitionTimer = null;
      isPopTransitionActive = false;
      // Clean up any leftover excess history entries (e.g. after non-nested modal jump)
      syncHistoryToStackNow();
    }, 120);

    const top = backStack[backStack.length - 1];
    try {
      top.invoke();
    } catch {
      // never break popstate loop
    }
    return;
  }

  // Root / Home screen (no open modals or inner screens):
  // User just popped the Exit Guard (1 -> 0). Show "press back again to exit" toast!
  // We intentionally do NOT call pushState here so a 2nd Back press exits natively!
  if (prevSeq >= 1 && landedSeq === 0) {
    notifyExitPrompt(true);
  }
}

export function initMobileBackNavigation(): void {
  if (typeof window === 'undefined' || isInitialized) return;
  isInitialized = true;

  const existing = window.history?.state as { __tzvApp?: boolean; __tzvSeq?: number } | null;
  if (existing && existing.__tzvApp && typeof existing.__tzvSeq === 'number') {
    currentHistorySeq = existing.__tzvSeq;
    exitGuardSeq = currentHistorySeq >= 1 ? 1 : null;
  } else {
    currentHistorySeq = 0;
    exitGuardSeq = null;
    try {
      window.history.replaceState(
        {
          ...(existing && typeof existing === 'object' ? existing : {}),
          __tzvApp: true,
          __tzvSeq: 0,
          __tzvKind: 'exit-base'
        },
        ''
      );
    } catch {
      // ignore
    }
  }

  window.addEventListener('popstate', handleWindowPopState);
  window.addEventListener('pointerdown', handlePointerDownEarly, { capture: true, passive: true });
  window.addEventListener('pointerup', handleUserActivationGesture, { capture: true, passive: true });
  window.addEventListener('touchend', handleUserActivationGesture, { capture: true, passive: true });
  window.addEventListener('click', handleUserActivationGesture, { capture: true, passive: true });
  window.addEventListener('keydown', handleUserActivationGesture, { capture: true, passive: true });
}

export function registerBackHandler(invoke: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  initMobileBackNavigation();

  // An inner screen or modal is opening: cancel any pending collapse or Home exit-guard push
  syncHistoryTimer = clearTimer(syncHistoryTimer);
  exitGuardArmTimer = clearTimer(exitGuardArmTimer);

  if (exitPromptActive) {
    notifyExitPrompt(false);
  }

  const id = nextBackEntryId++;
  let assignedSeq: number;
  let attachedPopId: number | null = null;
  let needsHistoryPush = false;

  if (isPopTransitionActive) {
    // Mounting as the destination of a phone Back press (e.g. AdminTeamModal -> AdminToolsModal):
    // Attach cleanly to the existing user-activated history entry WITHOUT calling pushState!
    attachedPopId = currentPopId;
    assignedSeq = currentHistorySeq;

    // If multiple nested handlers mount in the same Back transition (e.g. AdminToolsModal dev view),
    // stagger the lower handler(s) down by 1 so in-modal Back buttons keep exact history depth.
    const minLowerSeq = getBaseSeq() + 1;
    for (let i = backStack.length - 1; i >= 0; i -= 1) {
      if (backStack[i].attachedPopId === currentPopId) {
        backStack[i].seq = Math.max(minLowerSeq, backStack[i].seq - 1);
      } else {
        break;
      }
    }
  } else if (hasRealUserActivation()) {
    // Forward navigation triggered by a genuine user tap -> push a real user-activated history entry!
    assignedSeq = pushManagedHistoryEntry('layer');
  } else {
    // Mounted automatically on page load before any user gesture (e.g. session-restored system):
    // Do NOT call pushState yet (would mark Entry 0 skippable in Chromium!); wait for first real tap.
    assignedSeq = currentHistorySeq;
    needsHistoryPush = true;
  }

  backStack.push({ id, seq: assignedSeq, attachedPopId, needsHistoryPush, invoke });

  return () => {
    const idx = backStack.findIndex((e) => e.id === id);
    if (idx !== -1) {
      backStack.splice(idx, 1);
    }

    // Only collapse excess history when closed manually (X / backdrop / Cancel), NOT during popstate
    if (!isPopTransitionActive) {
      scheduleHistorySync();
    }
  };
}

export function subscribeExitPrompt(listener: ExitPromptListener): () => void {
  initMobileBackNavigation();
  exitPromptListeners.add(listener);
  return () => {
    exitPromptListeners.delete(listener);
  };
}

export function getActiveBackStackDepth(): number {
  return backStack.length;
}

export function getCurrentHistorySeqForTests(): number {
  return currentHistorySeq;
}

export function resetBackNavigationForTests(): void {
  unlockBodyTimer = clearTimer(unlockBodyTimer);
  popTransitionTimer = clearTimer(popTransitionTimer);
  syncHistoryTimer = clearTimer(syncHistoryTimer);
  exitGuardArmTimer = clearTimer(exitGuardArmTimer);
  exitPromptTimer = clearTimer(exitPromptTimer);

  bodyLockCount = 0;
  isBodyCurrentlyLocked = false;
  backStack.length = 0;
  exitPromptListeners.clear();
  currentHistorySeq = 0;
  exitGuardSeq = null;
  suppressNextPopCount = 0;
  hasUserInteractedFallback = false;
  isPopTransitionActive = false;
  currentPopId = 0;
  exitPromptActive = false;
  isInitialized = false;
}

/**
 * Hooks into mobile Android Back button & iOS swipe-back while `active` is true.
 * LIFO order guarantees nested dialogs / Lightbox close before their parent modal.
 */
export function useMobileBackHandler(active: boolean, onBack: () => void): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!active) return;
    return registerBackHandler(() => {
      onBackRef.current();
    });
  }, [active]);
}

/**
 * Combined modal UX hook: locks background scrolling smoothly (iOS/Android/Desktop)
 * AND maps phone Back button / swipe-back to `onBack`.
 */
export function useModalUx(
  active: boolean,
  onBack: () => void,
  options: { lockScroll?: boolean } = {}
): void {
  const shouldLock = options.lockScroll !== false;
  useBodyScrollLock(active && shouldLock);
  useMobileBackHandler(active, onBack);
}

/**
 * Subscribes to the root-screen Double-Back-to-Exit prompt ("לחץ שוב כדי לצאת").
 */
export function useExitPromptNotice(): boolean {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    return subscribeExitPrompt(setVisible);
  }, []);

  return visible;
}
