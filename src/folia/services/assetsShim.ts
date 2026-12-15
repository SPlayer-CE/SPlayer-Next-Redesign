export const loadMonetBackgroundImage = async () => null;
export const buildStoredMonetBackgroundImage = async () => null;
export const clearMonetBackgroundImage = async () => {};
export const isSupportedMonetBackgroundFile = () => false;
export const saveMonetBackgroundImage = async () => null;

export const loadMonetPortraitImage = async () => null;
export const buildStoredMonetPortraitImage = async () => null;
export const clearMonetPortraitImage = async () => {};
export const isSupportedMonetPortraitFile = () => false;
export const saveMonetPortraitImage = async () => null;

export const loadTemperaLayerImageBlobs = async () => [];
export const loadTemperaLayerImageThumbnails = async () => [];
export const clearTemperaLayerImage = async () => {};
export const isSupportedTemperaLayerImageFile = () => false;
export const prepareTemperaLayerImage = async () => null;
export const saveTemperaLayerImage = async () => null;
export type StoredTemperaLayerImage = Record<string, unknown>;

export const resolveTemperaImageArchive = async () => null;
export const createTemperaImageArchive = async () => null;
export const readTemperaImageArchiveFile = async () => null;
export class TemperaArchiveTooLargeError extends Error {}

export const loadCappellaAvatarPack = async () => ({});
export const buildStoredCappellaAvatar = async () => null;
export const clearCustomCappellaAvatar = async () => {};
export const isSupportedCappellaAvatarFile = () => false;
export const saveCustomCappellaAvatar = async () => null;

export const loadCappellaEmojiPack = async () => ({});
export const buildStoredCappellaEmojiPack = async () => null;
export const clearCustomCappellaEmojiPack = async () => {};
export const isSupportedCappellaEmojiFile = () => false;
export const saveCustomCappellaEmojiPack = async () => null;
