import api from '../api/axios';
import { createMfaClient } from './mfaClient.js';

export { createMfaClient };

const defaultClient = createMfaClient(api);

export const enrollMFA = defaultClient.enrollMFA;
export const confirmEnrollmentMFA = defaultClient.confirmEnrollmentMFA;
export const verifyMfaChallenge = defaultClient.verifyMfaChallenge;
export const verifyStepUpMFA = defaultClient.verifyStepUpMFA;
export const unenrollMFA = defaultClient.unenrollMFA;
export const regenerateRecoveryCodes = defaultClient.regenerateRecoveryCodes;
export const getMFAFactors = defaultClient.getMFAFactors;
export const verifyMFA = defaultClient.verifyMFA;
export const getAAL = defaultClient.getAAL;
export const verifyBackupCodeOnServer = defaultClient.verifyBackupCodeOnServer;
