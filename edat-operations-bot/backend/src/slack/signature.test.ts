import crypto from 'crypto';

import { checkSlackSignature } from './signature';
import { nowSeconds } from '../util';

const unitTestSecret = 'dummy-for-unit-testing';

function sha256hmac(secret: string, payload: string): string {
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(Buffer.from(payload));
  return hmac.digest('hex');
}

test('valid signature returns ok', () => {
  const timestamp = nowSeconds();
  const payload = `v0:${timestamp}:test=unit`;
  const signatureInfo = {
    timestamp,
    signature: `v0=${sha256hmac(unitTestSecret, payload)}`,
  };

  expect(checkSlackSignature(unitTestSecret, signatureInfo, Buffer.from('test=unit'))).toEqual({
    valid: true,
    reason: 'ok',
  });
});

test('invalid version number returns invalid signature', () => {
  const timestamp = nowSeconds();
  const payload = `v1:${timestamp}:test=unit`;
  const signatureInfo = {
    timestamp,
    signature: `v1=${sha256hmac(unitTestSecret, payload)}`,
  };

  expect(checkSlackSignature(unitTestSecret, signatureInfo, Buffer.from('test=unit'))).toEqual({
    valid: false,
    reason: 'invalid signature',
  });
});

test('timestamp over 5 minutes old returns invalid', () => {
  const timestamp = nowSeconds() - 5 * 60 - 1;
  const payload = `v0:${timestamp}:test=unit`;
  const signatureInfo = {
    timestamp,
    signature: `v0=${sha256hmac(unitTestSecret, payload)}`,
  };

  expect(checkSlackSignature(unitTestSecret, signatureInfo, Buffer.from('test=unit'))).toEqual({
    valid: false,
    reason: 'request timestamp is too old',
  });
});

test('timestamp over 5 minutes in future returns invalid', () => {
  const timestamp = nowSeconds() + 5 * 60 + 1;
  const payload = `v0:${timestamp}:test=unit`;
  const signatureInfo = {
    timestamp,
    signature: `v0=${sha256hmac(unitTestSecret, payload)}`,
  };

  expect(checkSlackSignature(unitTestSecret, signatureInfo, Buffer.from('test=unit'))).toEqual({
    valid: false,
    reason: 'request timestamp is too far in the future',
  });
});
