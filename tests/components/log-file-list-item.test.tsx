import { screen } from '@testing-library/react-native';
import { format } from 'date-fns';
import { LogFileListItem } from '../../src/components/event-logs/log-file-list-item';
import type { FileInfo } from '../../src/services/files/native-file-system.types';
import { renderWithProviders } from './render-with-providers';

const MODIFIED_AT = new Date(2024, 2, 15, 14, 30, 45).getTime();

describe('log-file-list-item', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2025, 0, 2, 3, 4, 5) });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each`
    uri                     | info                                                  | title      | description
    ${'file:///logs/a.txt'} | ${{ modificationTime: MODIFIED_AT, size: 500 }}       | ${'a.txt'} | ${'2024-03-15 14:30:45 [ 500 B ]'}
    ${'file:///logs/a.txt'} | ${{ modificationTime: MODIFIED_AT, size: 2000 }}      | ${'a.txt'} | ${'2024-03-15 14:30:45 [ 1.95 KB ]'}
    ${'b.txt'}              | ${{ modificationTime: MODIFIED_AT, size: undefined }} | ${'b.txt'} | ${'2024-03-15 14:30:45 [ 0 B ]'}
    ${'c.txt'}              | ${{}}                                                 | ${'c.txt'} | ${'2025-01-02 03:04:05 [  ]'}
    ${'d.txt'}              | ${{ modificationTime: undefined, size: 1 }}           | ${'d.txt'} | ${`${format(new Date(0), 'yyyy-MM-dd HH:mm:ss')} [ 1 B ]`}
  `('shows $title and "$description" for $info', async ({ uri, info, title, description }) => {
    // act
    await renderWithProviders(<LogFileListItem file={{ uri, ...info } as FileInfo} />);

    // assert
    expect(screen.getByText(title)).toBeOnTheScreen();
    expect(screen.getByText(description)).toBeOnTheScreen();
  });
});
