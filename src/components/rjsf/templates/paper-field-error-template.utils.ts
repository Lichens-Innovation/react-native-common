// validators may report the same message twice: suffix repeats with their occurrence count to keep keys unique habit-hooks-disable non-essential-comment
export const toKeyedMessages = (messages: string[]) => {
  const occurrences = new Map<string, number>();
  return messages.map((message) => {
    const occurrence = occurrences.get(message) ?? 0;
    occurrences.set(message, occurrence + 1);
    return { key: `${message}#${occurrence}`, message };
  });
};
