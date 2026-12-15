import {
  clearOwner,
  getDictationOwnerId,
  requestStart,
  subscribeToDictationOwner,
} from '../../src/components/voice-recognition/voice-recognition-coordinator';
import { resetSpeechMocks, speechModule } from './speech-mocks';

jest.mock(
  'expo-speech-recognition',
  () => jest.requireActual<typeof import('./speech-mocks')>('./speech-mocks').expoSpeechRecognitionMock
);

const POLL_INTERVAL_MS = 50;
const POLL_MAX_ATTEMPTS = 20;

const owner = (id: string, overrides: { abort?: () => void } = {}) => ({ id, preempt: jest.fn(), ...overrides });

describe('dictation coordinator', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    resetSpeechMocks();
  });

  afterEach(() => {
    clearOwner('a');
    clearOwner('b');
    jest.useRealTimers();
  });

  it('starts at once when nobody holds the microphone', async () => {
    // arrange
    const startSession = jest.fn();

    // act
    await requestStart(owner('a'), startSession);

    // assert
    expect(startSession).toHaveBeenCalledTimes(1);
    expect(getDictationOwnerId()).toBe('a');
    expect(speechModule.getStateAsync).not.toHaveBeenCalled();
  });

  it('does not preempt an owner that restarts', async () => {
    // arrange
    const a = owner('a');
    await requestStart(a, jest.fn());

    // act
    await requestStart(a, jest.fn());

    // assert
    expect(a.preempt).not.toHaveBeenCalled();
    expect(speechModule.abort).not.toHaveBeenCalled();
  });

  it('preempts, aborts and waits for the recognizer to be inactive before the next owner starts', async () => {
    // arrange
    const a = owner('a');
    const startSession = jest.fn();
    await requestStart(a, jest.fn());
    speechModule.getStateAsync.mockResolvedValueOnce('recognizing').mockResolvedValueOnce('stopping');

    // act
    const starting = requestStart(owner('b'), startSession);
    await jest.advanceTimersByTimeAsync(2 * POLL_INTERVAL_MS - 1);
    const wasStartedEarly = startSession.mock.calls.length > 0;
    const ownerWhileWaiting = getDictationOwnerId();
    await jest.advanceTimersByTimeAsync(1);
    await starting;

    // assert
    expect(a.preempt).toHaveBeenCalledTimes(1);
    expect(speechModule.abort).toHaveBeenCalledTimes(1);
    expect(wasStartedEarly).toBe(false);
    expect(ownerWhileWaiting).toBeNull();
    expect(speechModule.getStateAsync).toHaveBeenCalledTimes(3);
    expect(startSession).toHaveBeenCalledTimes(1);
    expect(getDictationOwnerId()).toBe('b');
  });

  it("uses the previous owner's own abort when it has one", async () => {
    // arrange
    const abort = jest.fn();
    await requestStart(owner('a', { abort }), jest.fn());

    // act
    await requestStart(owner('b'), jest.fn());

    // assert
    expect(abort).toHaveBeenCalledTimes(1);
    expect(speechModule.abort).not.toHaveBeenCalled();
  });

  it('starts anyway when the recognizer never becomes inactive', async () => {
    // arrange
    const startSession = jest.fn();
    await requestStart(owner('a'), jest.fn());
    speechModule.getStateAsync.mockResolvedValue('recognizing');

    // act
    const starting = requestStart(owner('b'), startSession);
    await jest.advanceTimersByTimeAsync(POLL_MAX_ATTEMPTS * POLL_INTERVAL_MS);
    await starting;

    // assert
    expect(speechModule.getStateAsync).toHaveBeenCalledTimes(POLL_MAX_ATTEMPTS);
    expect(startSession).toHaveBeenCalledTimes(1);
  });

  it('rejects without starting when the recognizer state cannot be read', async () => {
    // arrange
    const startSession = jest.fn();
    await requestStart(owner('a'), jest.fn());
    speechModule.getStateAsync.mockRejectedValue(new Error('no state'));

    // act
    const starting = requestStart(owner('b'), startSession);

    // assert
    await expect(starting).rejects.toThrow('no state');
    expect(startSession).not.toHaveBeenCalled();
    expect(getDictationOwnerId()).toBeNull();
  });

  it('notifies subscribers on owner changes only, until they unsubscribe', async () => {
    // arrange
    const listener = jest.fn();
    const unsubscribe = subscribeToDictationOwner(listener);

    // act
    await requestStart(owner('a'), jest.fn());
    await requestStart(owner('a'), jest.fn());
    clearOwner('someone-else');
    clearOwner('a');
    unsubscribe();
    await requestStart(owner('b'), jest.fn());

    // assert
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
