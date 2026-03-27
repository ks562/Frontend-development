import { DateTime } from 'luxon';

const onValues = ['true', 'on', 'yes'];

export function parseCheckboxInput(input: string | boolean | undefined | null): boolean {
  if (typeof input === 'string') {
    return onValues.includes(input);
  }
  return input ?? false;
}

export function parseIsoDateTimeInput(input: string): Date {
  const dt = DateTime.fromISO(input, { zone: 'utc' });
  if (!dt.isValid) {
    throw new TypeError('Invalid date time string');
  }
  return dt.toJSDate();
}
