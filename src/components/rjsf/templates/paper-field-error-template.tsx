import type { FieldErrorProps } from '@rjsf/utils';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useAppTheme } from '../../../theme/theme.index';
import { toKeyedMessages } from './paper-field-error-template.utils';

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
