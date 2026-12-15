import { getFilenameOnly } from '@lichens-innovation/ts-common';
import { FunctionComponent } from 'react';
import { Icon, IconButton, List } from 'react-native-paper';
import { FileInfo } from '../../services/files/native-file-system.types';
import { useAppTheme } from '../../theme/theme';
import { shareTextFile } from '../../utils/files/sharing.utils';
import { describeLogFile } from './log-file-list-item.utils';

export interface LogFileListItemProps {
  file: FileInfo;
}

export const LogFileListItem: FunctionComponent<LogFileListItemProps> = ({ file }) => {
  const theme = useAppTheme();

  return (
    <List.Item
      title={getFilenameOnly(file.uri)}
      description={describeLogFile(file)}
      left={(props) => <List.Icon {...props} icon={(props) => <Icon source="file-document" {...props} />} />}
      right={() => (
        <IconButton iconColor={theme.colors.primary} icon="share" onPress={() => void shareTextFile(file.uri)} />
      )}
    />
  );
};
