import { pollUntil } from '@lichens-innovation/ts-common';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';

interface Owner {
  id: string;
  preempt: () => void;
  /** habit-hooks-disable non-essential-comment
   * Stops whatever the owner started. Defaults to aborting expo-speech-recognition, which is what
   * every owner used before on-device transcription existed; an owner capturing audio some other
   * way passes its own teardown here.
   */
  abort?: () => void;
}

let currentOwner: Owner | null = null;

/** habit-hooks-disable non-essential-comment
 * Subscribers to "who holds the microphone". There is one recorder and one model, so a second field
 * starting while the first is still going corrupts both; the text inputs use this to disable their
 * own microphone whenever another field owns the session.
 */
const ownerListeners = new Set<() => void>();

const setCurrentOwner = (owner: Owner | null) => {
  if (currentOwner?.id === owner?.id) return;
  currentOwner = owner;
  ownerListeners.forEach((listener) => listener());
};

export const subscribeToDictationOwner = (listener: () => void): (() => void) => {
  ownerListeners.add(listener);
  return () => {
    ownerListeners.delete(listener);
  };
};

export const getDictationOwnerId = (): string | null => currentOwner?.id ?? null;

const POLL_INTERVAL_MS = 50;
const POLL_MAX_ATTEMPTS = 20;

const waitForInactive = () =>
  pollUntil({
    fetchValue: () => ExpoSpeechRecognitionModule.getStateAsync(),
    predicate: (state) => state === 'inactive',
    maxAttempts: POLL_MAX_ATTEMPTS,
    intervalMs: POLL_INTERVAL_MS,
  });

const abortExpo = () => {
  ExpoSpeechRecognitionModule.abort();
};

export const requestStart = async (owner: Owner, startSession: () => void): Promise<void> => {
  if (currentOwner && currentOwner.id !== owner.id) {
    const prev = currentOwner;
    setCurrentOwner(null);
    prev.preempt();
    (prev.abort ?? abortExpo)();
    await waitForInactive();
  }
  setCurrentOwner(owner);
  startSession();
};

export const clearOwner = (id: string): void => {
  if (currentOwner?.id === id) setCurrentOwner(null);
};
