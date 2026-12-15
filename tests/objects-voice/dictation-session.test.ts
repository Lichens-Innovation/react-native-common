import { act } from '@testing-library/react-native';
import { logger, setOnDeviceSpeechEngine } from '@lib';
import {
  clearDictation,
  preemptDictation,
  releaseDictationOnUnmount,
  toggleDictation,
} from '../../src/components/voice-recognition/dictation/dictation-controls';
import {
  armSessionTimeout,
  createDictationRefs,
  endSession,
} from '../../src/components/voice-recognition/dictation/dictation-session';
import type { DictationSessionContext } from '../../src/components/voice-recognition/dictation/dictation-session.types';
import { handleSystemAudioEnd } from '../../src/components/voice-recognition/dictation/dictation-system-engine';
import { clearOwner, getDictationOwnerId } from '../../src/components/voice-recognition/voice-recognition-coordinator';
import { createEngine, resetSpeechMocks, speechModule } from './speech-mocks';

jest.mock(
  'expo-speech-recognition',
  () => jest.requireActual<typeof import('./speech-mocks')>('./speech-mocks').expoSpeechRecognitionMock
);

const AUDIO_END_TIMEOUT_MS = 10_000;
const FILE_FALLBACK_TIMEOUT_MS = 30_000;
const OWNER_IDS = ['field-a', 'field-b'];

// a context that behaves like the hook state: setters write back to the context habit-hooks-disable non-essential-comment
const createContext = (overrides: Partial<DictationSessionContext> = {}): DictationSessionContext => {
  const ctx: DictationSessionContext = {
    refs: createDictationRefs(),
    ownerId: 'field-a',
    query: '',
    languageCode: 'fr-CA',
    persistRecording: true,
    phase: 'idle',
    recordingValue: '',
    recordingUri: null,
    setPhase: (next) => Object.assign(ctx, { phase: next }),
    setRecordingValue: (next) => Object.assign(ctx, { recordingValue: next }),
    setRecordingUri: (next) => Object.assign(ctx, { recordingUri: next }),
    onValueChange: jest.fn(),
    ...overrides,
  };
  ctx.refs.preempt.current = () => preemptDictation(ctx);
  return ctx;
};

const flush = () => act(async () => jest.advanceTimersByTimeAsync(0));

const toggle = async (ctx: DictationSessionContext) => {
  toggleDictation(ctx);
  await flush();
};

const startRecording = async (overrides: Partial<DictationSessionContext> = {}) => {
  const ctx = createContext(overrides);
  await toggle(ctx);
  return ctx;
};

const startAwaitingAudio = async () => {
  const ctx = await startRecording();
  ctx.recordingValue = 'hello';
  await toggle(ctx);
  return ctx;
};

describe('dictation session', () => {
  let warnSpy: jest.SpyInstance;
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    resetSpeechMocks();
    setOnDeviceSpeechEngine(null);
    warnSpy = jest.spyOn(logger, 'warn').mockImplementation(() => {});
    errorSpy = jest.spyOn(logger, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    OWNER_IDS.forEach(clearOwner);
    setOnDeviceSpeechEngine(null);
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('starts with refs that can be preempted harmlessly', () => {
    expect(() => createDictationRefs().preempt.current()).not.toThrow();
  });

  describe('session timeout', () => {
    it('releases the field when the audio file never arrives', async () => {
      // arrange
      const ctx = await startAwaitingAudio();

      // act
      await jest.advanceTimersByTimeAsync(AUDIO_END_TIMEOUT_MS - 1);
      const phaseJustBefore = ctx.phase;
      await jest.advanceTimersByTimeAsync(1);

      // assert
      expect(phaseJustBefore).toBe('awaitingAudioEnd');
      expect(ctx.phase).toBe('idle');
      expect(getDictationOwnerId()).toBeNull();
      expect(warnSpy).toHaveBeenCalledTimes(1);
    });

    it('is cancelled once the audio file arrives', async () => {
      // arrange
      const ctx = await startAwaitingAudio();

      // act
      handleSystemAudioEnd(ctx, 'file:///a.wav');

      // assert
      expect(jest.getTimerCount()).toBe(0);
      expect(ctx.onValueChange).toHaveBeenLastCalledWith({ value: 'hello', recordingUri: 'file:///a.wav' });
      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('is cancelled on unmount', async () => {
      // arrange
      const ctx = await startAwaitingAudio();

      // act
      releaseDictationOnUnmount(ctx.refs, ctx.ownerId);

      // assert
      expect(jest.getTimerCount()).toBe(0);
      expect(getDictationOwnerId()).toBeNull();
    });

    it('is cancelled when the field is cleared', async () => {
      // arrange
      const ctx = await startAwaitingAudio();

      // act
      clearDictation(ctx);

      // assert
      expect(jest.getTimerCount()).toBe(0);
      expect(ctx.phase).toBe('idle');
      expect(ctx.onValueChange).toHaveBeenLastCalledWith({ value: '' });
    });

    it('is replaced, not stacked, when armed again', async () => {
      // arrange
      const ctx = createContext();
      const first = jest.fn();
      const second = jest.fn();
      armSessionTimeout(ctx.refs, 100, first);

      // act
      armSessionTimeout(ctx.refs, 200, second);
      await jest.advanceTimersByTimeAsync(200);

      // assert
      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledTimes(1);
    });

    it('can be armed again after it fired', async () => {
      // arrange
      const ctx = createContext();
      const onTimeout = jest.fn();
      armSessionTimeout(ctx.refs, 100, onTimeout);
      await jest.advanceTimersByTimeAsync(100);

      // act
      armSessionTimeout(ctx.refs, 100, onTimeout);
      await jest.advanceTimersByTimeAsync(100);
      endSession(ctx);

      // assert
      expect(onTimeout).toHaveBeenCalledTimes(2);
    });

    it('ends a file fallback that never finishes', async () => {
      // arrange
      setOnDeviceSpeechEngine(createEngine({ stopAndTranscribe: jest.fn(async () => null) }));
      const ctx = await startRecording();
      await toggle(ctx);
      const phaseAfterStop = ctx.phase;

      // act
      await jest.advanceTimersByTimeAsync(FILE_FALLBACK_TIMEOUT_MS);

      // assert
      expect(phaseAfterStop).toBe('fileFallback');
      expect(ctx.phase).toBe('idle');
      expect(ctx.recordingUri).toBe('file:///capture.wav');
    });
  });

  describe('another field takes the microphone', () => {
    it('commits the running system transcript, then starts the other field', async () => {
      // arrange
      const a = await startRecording();
      a.recordingValue = 'half a sentence';

      // act
      const b = await startRecording({ ownerId: 'field-b' });

      // assert
      expect(a.onValueChange).toHaveBeenCalledWith({ value: 'half a sentence' });
      expect(a.phase).toBe('idle');
      expect(b.phase).toBe('recording');
      expect(getDictationOwnerId()).toBe('field-b');
      expect(speechModule.abort).not.toHaveBeenCalled();
    });

    it('transcribes what an on-device capture already recorded', async () => {
      // arrange
      const engine = createEngine();
      setOnDeviceSpeechEngine(engine);
      const a = await startRecording();

      // act
      await startRecording({ ownerId: 'field-b' });

      // assert
      expect(engine.stopAndTranscribe).toHaveBeenCalledTimes(1);
      expect(engine.abortCapture).not.toHaveBeenCalled();
      expect(a.onValueChange).toHaveBeenCalledWith({ value: 'on device text', recordingUri: 'file:///capture.wav' });
    });

    it.each`
      engineName     | hasEngine
      ${'on-device'} | ${true}
      ${'system'}    | ${false}
    `('aborts an $engineName capture its preempt did not stop', async ({ hasEngine }) => {
      // arrange
      const engine = createEngine();
      setOnDeviceSpeechEngine(hasEngine ? engine : null);
      const a = await startRecording();
      a.refs.preempt.current = () => {};

      // act
      await startRecording({ ownerId: 'field-b' });

      // assert
      expect(engine.abortCapture).toHaveBeenCalledTimes(hasEngine ? 1 : 0);
      expect(speechModule.abort).toHaveBeenCalledTimes(hasEngine ? 0 : 1);
    });

    it('ignores a preempt while idle', () => {
      // arrange
      const ctx = createContext();

      // act
      preemptDictation(ctx);

      // assert
      expect(ctx.onValueChange).not.toHaveBeenCalled();
      expect(ctx.phase).toBe('idle');
    });
  });

  it('logs when dictation cannot start', async () => {
    // arrange
    const failure = new Error('start refused');
    speechModule.start.mockImplementation(() => {
      throw failure;
    });

    // act
    await startRecording();

    // assert
    expect(errorSpy).toHaveBeenCalledWith('[VoiceRecognitionTextInput] dictation failed to start', failure);
  });
});
