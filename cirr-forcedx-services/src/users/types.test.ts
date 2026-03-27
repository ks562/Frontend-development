import { User, UserRole } from './types';

test.each([
  {
    roles: [UserRole.admin],
    isAdmin: true,
    isDeployer: false,
    isReader: false,
  },
  {
    roles: [UserRole.deploy],
    isAdmin: false,
    isDeployer: true,
    isReader: false,
  },
  {
    roles: [UserRole.read],
    isAdmin: false,
    isDeployer: false,
    isReader: true,
  },
  {
    roles: [UserRole.admin, UserRole.deploy],
    isAdmin: true,
    isDeployer: true,
    isReader: false,
  },
  {
    roles: [],
    isAdmin: false,
    isDeployer: false,
    isReader: false,
  },
  {
    roles: ['invalid'],
    isAdmin: false,
    isDeployer: false,
    isReader: false,
  },
])('role helper results for user with roles $roles', (testCase) => {
  const user = new User({
    id: '0000',
    name: 'Bob Example',
    roles: testCase.roles,
    email: 'bob@example.lilly.com',
  });

  expect(user.isAdmin).toBe(testCase.isAdmin);
  expect(user.isDeployer).toBe(testCase.isDeployer);
  expect(user.isReader).toBe(testCase.isReader);
});
