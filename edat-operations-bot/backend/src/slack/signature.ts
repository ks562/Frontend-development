import crypto from 'crypto';

import { nowSeconds } from '../util';

type SignatureCheckResult = {
  valid: boolean;
  reason: string;
};

type SlackSignature = {
  // Number of seconds since Unix epoch
  timestamp: number;
  signature: string;
};

function safeStringCompare(a: string, b: string): boolean {
  // NOTE: Length check MUST be done before `crypto.timeSafeEqual`
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

export function calculateSlackSignature(
  secret: string,
  timestamp: number,
  payload: Buffer
): string {
  const version = 'v0';

  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(Buffer.from(`${version}:${timestamp}:`));
  hmac.update(payload);
  const signatureHex = hmac.digest('hex');

  return `${version}=${signatureHex}`;
}

// https://api.slack.com/authentication/verifying-requests-from-slack
export function checkSlackSignature(
  secret: string,
  signatureInfo: SlackSignature,
  payload: Buffer
): SignatureCheckResult {
  const nowTimestamp = nowSeconds();
  const timestampDiff = nowTimestamp - signatureInfo.timestamp;
  if (timestampDiff > 5 * 60) {
    // Request is too old, reject it to prevent a possible reply attack.
    return {
      valid: false,
      reason: 'request timestamp is too old',
    };
  }
  if (timestampDiff < -5 * 60) {
    // Request timestamp is too far in the future. NOTE: We need to
    // allow a little bit in the future due to clock skew.
    return {
      valid: false,
      reason: 'request timestamp is too far in the future',
    };
  }

  const expectedSignature = calculateSlackSignature(secret, signatureInfo.timestamp, payload);
  if (!safeStringCompare(signatureInfo.signature, expectedSignature)) {
    return {
      valid: false,
      reason: 'invalid signature',
    };
  }

  return { valid: true, reason: 'ok' };
}
