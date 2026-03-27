import { UserModel } from './models';
import UserDbRepo from './repo';
import { User } from './types';

jest.mock('./models');

const MockUserModel = UserModel as jest.MockedClass<typeof UserModel>;
const mockCreate = MockUserModel.create as jest.MockedFunction<typeof UserModel.create>;
const mockFindOne = MockUserModel.findOne as jest.MockedFunction<typeof UserModel.findOne>;
const mockUpdate = MockUserModel.update as jest.MockedFunction<typeof UserModel.update>;
const mockDestroy = MockUserModel.destroy as jest.MockedFunction<typeof UserModel.destroy>;

const repo = new UserDbRepo();
const bob = new User({
  id: '0000',
  name: 'Bob Example',
  roles: [],
  email: 'bob@example.lilly.com',
});
const carol = new User({
  id: '0001',
  name: 'Carol Example',
  roles: ['admin'],
  email: 'carol@example.lilly.com',
});
const dan = new User({
  id: '0003',
  name: 'Dan Example',
  roles: ['read'],
  email: 'dan@example.com',
  systemId: 'A000000',
  globalId: '0000000',
});

beforeEach(() => {
  MockUserModel.mockClear();
  mockCreate.mockClear();
  mockFindOne.mockClear();
  mockUpdate.mockClear();
  mockDestroy.mockClear();
});

describe('retrieve user', () => {
  test('missing user returns undefined', async () => {
    mockFindOne.mockResolvedValue(null);
    const user = await repo.retrieve('9999');
    expect(user).toBeUndefined();
  });

  test('retrieve an existing plain user', async () => {
    mockFindOne.mockResolvedValue({
      id: '0000',
      name: 'Bob Example',
      email: 'bob@example.lilly.com',
      roles: '',
    } as UserModel);
    const user = await repo.retrieve('0000');
    expect(user).toEqual(bob);
  });

  test('retrieve an existing admin user', async () => {
    mockFindOne.mockResolvedValue({
      id: '0001',
      name: 'Carol Example',
      email: 'carol@example.lilly.com',
      roles: 'admin',
    } as UserModel);
    const user = await repo.retrieve('0001');
    expect(user).toEqual(carol);
  });
});

describe('register or update user', () => {
  test('new users get registered', async () => {
    mockFindOne.mockResolvedValue(null);
    const user = await repo.registerOrUpdate({
      id: '0003',
      name: 'Dan Example',
      roles: ['read'],
      email: 'dan@example.com',
      systemId: 'A000000',
      globalId: '0000000',
    });
    expect(MockUserModel.create).toHaveBeenCalledWith({
      id: '0003',
      name: 'Dan Example',
      roles: 'read',
      email: 'dan@example.com',
      systemId: 'A000000',
      globalId: '0000000',
    });
    expect(MockUserModel.update).not.toHaveBeenCalled();
    expect(user).toEqual(dan);
  });

  test('user login with same information does not update registration', async () => {
    mockFindOne.mockResolvedValue({
      id: '0000',
      name: 'Bob Example',
      roles: '',
      email: 'bob@example.lilly.com',
    } as UserModel);
    const user = await repo.registerOrUpdate({
      id: '0000',
      name: 'Bob Example',
      roles: [],
      email: 'bob@example.lilly.com',
    });
    expect(MockUserModel.create).not.toHaveBeenCalled();
    expect(MockUserModel.update).not.toHaveBeenCalled();
    expect(user).toEqual(bob);
  });

  test('user login with all new information updates registration', async () => {
    mockFindOne.mockResolvedValue({
      id: '0001',
      name: 'Carol Example',
      roles: 'admin',
      email: 'carol@example.lilly.com',
    } as UserModel);
    const user = await repo.registerOrUpdate({
      id: '0001',
      name: 'Carolina Example',
      roles: ['admin', 'deploy'],
      email: 'carolina@example.lilly.com',
      systemId: 'A000001',
      globalId: '0000001',
    });
    expect(MockUserModel.create).not.toHaveBeenCalled();
    expect(MockUserModel.update).toHaveBeenCalledWith(
      {
        name: 'Carolina Example',
        roles: 'admin,deploy',
        email: 'carolina@example.lilly.com',
        systemId: 'A000001',
        globalId: '0000001',
      },
      {
        where: { id: '0001' },
      }
    );
    expect(user).toEqual(
      new User({
        id: '0001',
        name: 'Carolina Example',
        roles: ['admin', 'deploy'],
        email: 'carolina@example.lilly.com',
        systemId: 'A000001',
        globalId: '0000001',
      })
    );
  });

  test('user login with some new information updates registration', async () => {
    mockFindOne.mockResolvedValue({
      id: '0001',
      name: 'Carol Example',
      roles: 'admin',
      email: 'carol@example.lilly.com',
    } as UserModel);
    const user = await repo.registerOrUpdate({
      id: '0001',
      name: 'Carol Example',
      roles: ['admin'],
      email: 'carol@example.lilly.com',
      systemId: 'A000001',
      globalId: '0000001',
    });
    expect(MockUserModel.create).not.toHaveBeenCalled();
    expect(MockUserModel.update).toHaveBeenCalledWith(
      {
        systemId: 'A000001',
        globalId: '0000001',
      },
      {
        where: { id: '0001' },
      }
    );
    expect(user).toEqual(
      new User({
        id: '0001',
        name: 'Carol Example',
        roles: ['admin'],
        email: 'carol@example.lilly.com',
        systemId: 'A000001',
        globalId: '0000001',
      })
    );
  });
});

test('unregister user', () => {
  repo.unregister(bob);
  expect(MockUserModel.destroy).toHaveBeenCalledWith({
    where: { id: '0000' },
  });
});
