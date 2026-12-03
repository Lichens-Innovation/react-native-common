import type { FieldErrorProps } from '@rjsf/utils';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useAppTheme } from '../../../theme/theme.index';

// validators may report the same message twice: suffix repeats with their occurrence count to keep keys unique habit-hooks-disable non-essential-comment
const toKeyedMessages = (messages: string[]) => {
  const occurrences = new Map<string, number>();
  return messages.map((message) => {
    const occurrence = occurrences.get(message) ?? 0;
    occurrences.set(message, occurrence + 1);
    return { key: `${message}#${occurrence}`, message };
  });
};

export const PaperFieldErrorTemplate = ({ errors }: FieldErrorProps) => {
  const styles = useStyles();

  if (!errors || errors.length === 0) return null;

  return (
    <View style={styles.errorList}>
      {toKeyedMessages(errors as string[]).map(({ key, message }) => (
        <Text key={key} variant="bodySmall" style={styles.fieldError}>
          {message}
        </Text>
      ))}
    </View>
  );
};

const useStyles = () => {
  const theme = useAppTheme();

  return useMemo(
    () =>
      StyleSheet.create({
        errorList: {
          marginTop: theme.spacing(1),
          gap: theme.spacing(0.5),
        },
        fieldError: {
          color: theme.colors.error,
        },
      }),
    [theme]
  );
};
