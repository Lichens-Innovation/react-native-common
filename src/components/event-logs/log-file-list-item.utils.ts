import { format } from 'date-fns';
import { filesize } from 'filesize';
import type { FileInfo } from '../../services/files/native-file-system.types';

export const describeLogFile = (file: FileInfo) => {
  const updatedAt = 'modificationTime' in file ? new Date(file.modificationTime ?? 0) : new Date();
  const formattedUpdatedAt = format(updatedAt, 'yyyy-MM-dd HH:mm:ss');
  const size = 'size' in file ? filesize(file.size ?? 0) : '';
  return `${formattedUpdatedAt} [ ${size} ]`;
};
