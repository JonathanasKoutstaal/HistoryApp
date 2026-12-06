import { useCallback, useSyncExternalStore } from 'react';
import { parseHash, type Route } from './route.ts';

/** Marks history entries this app pushed, so "back" knows it can simply go back. */
interface AppHistoryState {
  pushedByApp: true;
}

function isPushedByApp(state: unknown): state is AppHistoryState {
  return typeof state === 'object' && state !== null && 'pushedByApp' in state;
}

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  window.addEventListener('hashchange', onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener('hashchange', onChange);
  };
}

function getHash() {
  return window.location.hash;
}

function notify() {
  // pushState and replaceState don't fire events; tell the subscribers ourselves.
  window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
}

export function useHashRoute() {
  const hash = useSyncExternalStore(subscribe, getHash);
  const route: Route = parseHash(hash);

  /** Opens a page, adding it to the browser history (so Android's back button returns). */
  const navigate = useCallback((to: string) => {
    if (window.location.hash === to) return;
    window.history.pushState({ pushedByApp: true } satisfies AppHistoryState, '', to);
    notify();
  }, []);

  /**
   * Returns to the map. If the user came from the map, step back in history; if they
   * arrived on a shared link, replace the entry so "back" doesn't loop.
   */
  const goToMap = useCallback(() => {
    if (isPushedByApp(window.history.state)) {
      window.history.back();
    } else {
      window.history.replaceState(null, '', '#/');
      notify();
    }
  }, []);

  return { route, navigate, goToMap };
}
