import type { WatcherApiWithSignal } from './gasAdapter';
import { createGasAdapter } from './gasAdapter';
import { createLocalDemoAdapter } from './localDemoAdapter';

const rawUrl = (import.meta.env.VITE_GAS_WEB_APP_URL ?? '').trim();

export const isDemoMode: boolean = rawUrl.length === 0;

export const apiClient: WatcherApiWithSignal = isDemoMode
  ? createLocalDemoAdapter()
  : createGasAdapter(rawUrl);
