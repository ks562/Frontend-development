import { parseGithubRepoUrl } from './github';

test.each([
  ['cirr-forcedx-services', { owner: 'EliLillyCo', name: 'cirr-forcedx-services' }],
  ['cirr-forcedx-services.git', { owner: 'EliLillyCo', name: 'cirr-forcedx-services' }],
  ['Lilly/cirr-forcedx-services', { owner: 'Lilly', name: 'cirr-forcedx-services' }],
  ['Lilly/cirr-forcedx-services.git', { owner: 'Lilly', name: 'cirr-forcedx-services' }],
  [
    'http://github.com/Lilly/cirr-forcedx-services',
    { owner: 'Lilly', name: 'cirr-forcedx-services' },
  ],
  [
    'https://github.com/Lilly/cirr-forcedx-services',
    { owner: 'Lilly', name: 'cirr-forcedx-services' },
  ],
  [
    'http://github.com/Lilly/cirr-forcedx-services.git',
    { owner: 'Lilly', name: 'cirr-forcedx-services' },
  ],
  [
    'https://github.com/Lilly/cirr-forcedx-services.git',
    { owner: 'Lilly', name: 'cirr-forcedx-services' },
  ],
  ['github.com/Lilly', { owner: 'github.com', name: 'Lilly' }],
])('Github repository "%s" is parsed correctly', (url, expected) => {
  expect(parseGithubRepoUrl(url, 'EliLillyCo')).toEqual(expected);
});

test.each([
  ['cc'],
  ['e/c'],
  ['githerb.com/Lilly/my-app'],
  ['https://github.com/Lilly'],
  ['ftp://github.com/Lilly/my-app'],
])('"%s" is not a valid Github repository', (url) => {
  expect(parseGithubRepoUrl(url, 'EliLillyCo')).toBeNull();
});
