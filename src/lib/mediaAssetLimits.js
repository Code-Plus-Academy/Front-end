'use strict';

export const ASSET_CONTRACT_VERSION = '2026-12-19.v1';

export const ASSET_LIMITS = Object.freeze({
  singlePutLimitBytes: 100 * 1024 * 1024, // 100 MiB
  chatAttachmentMaxBytes: 2 * 1024 * 1024 * 1024, // 2 GiB
  dailyBytesPerUser: 5 * 1024 * 1024 * 1024, // 5 GiB
  maxActiveUploadsPerUser: 10,
  maxMultipartParts: 9500,
  singlePutPresignTtlSeconds: 900,
  multipartPartPresignTtlSeconds: 300,
  multipartPartBatchMax: 25,
  checksumAlgorithm: 'CRC64NVME',
  checksumType: 'FULL_OBJECT',
});

export function validateChatAttachmentSize(sizeBytes) {
  return Number.isSafeInteger(sizeBytes) && sizeBytes > 0 && sizeBytes <= ASSET_LIMITS.chatAttachmentMaxBytes;
}
