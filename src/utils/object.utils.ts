import * as tsCommon from '@lichens-innovation/ts-common';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { logger } from '../logger/logger';

/** habit-hooks-disable non-essential-comment
 * @deprecated Import `MediaType` from `@lichens-innovation/ts-common` instead.
 */
export type MediaType = tsCommon.MediaType;

/** habit-hooks-disable non-essential-comment
 * @deprecated Import `IMAGE_EXTENSIONS` from `@lichens-innovation/ts-common` instead.
 */
export const IMAGE_EXTENSIONS = tsCommon.IMAGE_EXTENSIONS;

/** habit-hooks-disable non-essential-comment
 * @deprecated Import `VIDEO_EXTENSIONS` from `@lichens-innovation/ts-common` instead.
 */
export const VIDEO_EXTENSIONS = tsCommon.VIDEO_EXTENSIONS;

/** habit-hooks-disable non-essential-comment
 * @deprecated Import `AUDIO_EXTENSIONS` from `@lichens-innovation/ts-common` instead.
 */
export const AUDIO_EXTENSIONS = tsCommon.AUDIO_EXTENSIONS;

/** habit-hooks-disable non-essential-comment
 * @deprecated Import `getMediaTypeFromUri` from `@lichens-innovation/ts-common` instead.
 */
export const getMediaTypeFromUri = tsCommon.getMediaTypeFromUri;

// Generating a thumbnail at 0ms sometimes fails, so 0.5s and 1s are tried first. habit-hooks-disable non-essential-comment
const THUMBNAIL_CANDIDATE_TIMES_MS = [500, 1000, 0];

interface VideoThumbnail {
  uri: string;
}

const getVideoThumbnail = async (uri: string): Promise<VideoThumbnail> => {
  for (const time of THUMBNAIL_CANDIDATE_TIMES_MS) {
    try {
      return await VideoThumbnails.getThumbnailAsync(uri, { time, quality: 0.7 });
    } catch (e: unknown) {
      logger.debug(`[getVideoThumbnail] No thumbnail at ${time}ms for [${uri}]`, e);
    }
  }
  return { uri: '' };
};

export const getThumbnailUri = async (
  // eslint-disable-next-line coding-guide/no-explicit-undefined-optional -- public API: `?` impossible before required params, callers may pass undefined
  uri: string | null | undefined,
  mediaType: tsCommon.MediaType
): Promise<string> => {
  if (tsCommon.isBlank(uri)) return '';
  if (mediaType === 'image') {
    return uri;
  } else if (mediaType === 'video') {
    const thumbnail = await getVideoThumbnail(uri);
    return thumbnail.uri;
  } else {
    return '';
  }
};
