import { parseSalesforceLoginUrlPartial } from './controller';

describe('Salesforce login URL parsing', () => {
  test.each([
    ['test', 'https://test.salesforce.com'],
    ['login', 'https://login.salesforce.com'],
    ['gso1.lly.full', 'https://gso1.lly.full.salesforce.com'],
    ['https://test.salesforce.com', 'https://test.salesforce.com'],
    ['test.salesforce.com', 'https://test.salesforce.com'],
  ])('URL partial "%s" is valid', (partial, expectedFullUrl) => {
    expect(parseSalesforceLoginUrlPartial(partial)).toBe(expectedFullUrl);
  });

  test.each([[''], ['.'], ['gso1..full'], ['http://test.salesforce.com']])(
    'URL partial "%s" is invalid',
    (partial) => {
      expect(() => parseSalesforceLoginUrlPartial(partial)).toThrow('Invalid Salesforce login URL');
    }
  );
});
