import { parseCheckboxInput, parseIsoDateTimeInput } from './inputHelpers';

describe('checkbox helper', () => {
  test.each([
    [true, true],
    [false, false],
    ['', false],
    ['true', true],
    ['on', true],
    ['yes', true],
    ['false', false],
    ['off', false],
    ['no', false],
    ['asdf', false],
    [undefined, false],
    [null, false],
  ])('checkbox input "%s" returns %p', (input, expected) => {
    expect(parseCheckboxInput(input)).toBe(expected);
  });
});

describe('ISO date helper', () => {
  test.each([
    ['2099-01-02T12:34:56Z', new Date('2099-01-02T12:34:56Z')],
    ['2099-01-02T12:34:56', new Date('2099-01-02T12:34:56Z')],
    ['2099-01-02T12:34:56-04:00', new Date('2099-01-02T16:34:56Z')],
    ['2099-01-02', new Date('2099-01-02T00:00:00Z')],
  ])('properly parses "%s" into Date', (input, expected) => {
    expect(parseIsoDateTimeInput(input)).toEqual(expected);
  });

  test('empty date string returns undefined by default', () => {
    expect(() => parseIsoDateTimeInput('')).toThrow('Invalid date time string');
  });
});
