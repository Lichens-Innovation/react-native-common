import * as tsCommon from '@lichens-innovation/ts-common';

/** habit-hooks-disable non-essential-comment
 * @deprecated Import `dateToISOLikeButLocal` from `@lichens-innovation/ts-common` instead.
 */
export const dateToISOLikeButLocal = tsCommon.dateToISOLikeButLocal;

export const nowToISOLikeButLocal = (): string => tsCommon.dateToISOLikeButLocal(new Date());

export const nowToISOLikeButLocalForFilename = (): string => {
  const isoLocal = nowToISOLikeButLocal();
  const isoLocalForFilename = isoLocal.replace(/:/g, '-');

  return isoLocalForFilename;
};
