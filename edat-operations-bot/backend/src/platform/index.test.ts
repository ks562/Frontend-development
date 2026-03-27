import Fastify from 'fastify';

import { Platform, PlatformRepo, platformRoutes } from '.';
import { NotFoundError } from '../errors';

const then = new Date('2022-01-02T12:45:00Z');
const now = new Date('2022-01-02T14:45:00Z');

export class PlatformDummyRepo implements PlatformRepo {
  private storage: Record<number, Platform> = {};
  private nextId = 0;

  create(name: string, assignmentGroupId: number): Promise<Platform> {
    const platform = {
      id: this.nextId,
      name,
      assignmentGroupId,
      createdAt: then,
      updatedAt: then,
    };
    this.nextId += 1;
    this.storage[platform.id] = platform;
    return Promise.resolve(platform);
  }

  retrieveAll(pageSize: number, cursor: number): Promise<Platform[]> {
    const result = Object.values(this.storage).slice(cursor, cursor + pageSize);
    return Promise.resolve(result);
  }

  retrieve(id: number): Promise<Platform> {
    const platform = this.storage[id];
    if (!platform) {
      throw new NotFoundError(`Platform with ID "${id}" not found.`);
    }
    return Promise.resolve(platform);
  }

  async update(id: number, newName: string, newAssignmentGroupId: number): Promise<Platform> {
    const platform = await this.retrieve(id);
    const updatedPlatform = {
      id: platform.id,
      name: newName,
      assignmentGroupId: newAssignmentGroupId,
      createdAt: platform.createdAt,
      updatedAt: now,
    };
    this.storage[updatedPlatform.id] = updatedPlatform;
    return Promise.resolve(updatedPlatform);
  }

  delete(id: number): Promise<void> {
    delete this.storage[id];
    return Promise.resolve();
  }

  clear() {
    this.storage = {};
  }
}

const app = Fastify({
  logger: {
    level: 'fatal',
    transport: {
      target: 'pino-pretty',
    },
  },
});
const platformRepo = new PlatformDummyRepo();
app.register(platformRoutes, { platformRepo });

beforeEach(() => {
  platformRepo.clear();
});

describe('Create Platform', () => {
  test('create a platform', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/platforms',
      payload: {
        name: 'TESTNAME',
        assignmentGroupId: 2,
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({
      status: 'success',
      data: {
        platform: {
          id: 0,
          name: 'TESTNAME',
          assignmentGroupId: 2,
          createdAt: '2022-01-02T12:45:00.000Z',
          updatedAt: '2022-01-02T12:45:00.000Z',
        },
      },
    });
  });

  test('create a platform with name exceed 255 characters', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/platforms',
      payload: {
        name: 's'.repeat(256),
        assignmentGroupId: 2,
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Platform name should not exceed 255 characters',
    });
  });

  test('creating a platform with an empty name returns invalid input error', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/platforms',
      payload: {
        name: '',
        assignmentGroupId: 2,
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Platform name must have at least 3 characters',
    });
  });
});

describe('Retrieve Platform List', () => {
  test('retrieving empty platform repo returns empty list', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/platforms',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'success',
      data: {
        platforms: [],
        pagination: {
          pageSize: 25,
          next: null,
          previous: null,
        },
      },
    });
  });

  test('retrieving a non-empty platform list', async () => {
    const platformList = [
      await platformRepo.create('A', 2),
      await platformRepo.create('B', 2),
      await platformRepo.create('C', 2),
      await platformRepo.create('D', 2),
      await platformRepo.create('E', 2),
    ];

    const response = await app.inject({
      method: 'GET',
      url: '/api/platforms',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'success',
      data: {
        platforms: JSON.parse(JSON.stringify(platformList)),
        pagination: {
          pageSize: 25,
          next: null,
          previous: null,
        },
      },
    });
  });

  describe('Pagination', () => {
    let platformList: Platform[] = [];

    beforeEach(async () => {
      platformList = [
        await platformRepo.create('A', 2),
        await platformRepo.create('B', 2),
        await platformRepo.create('C', 2),
        await platformRepo.create('D', 2),
        await platformRepo.create('E', 2),
      ];
    });

    test('Retrieve First Page of Results', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/platforms',
        query: { pageSize: '2' },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'success',
        data: {
          platforms: JSON.parse(JSON.stringify([platformList[0], platformList[1]])),
          pagination: {
            pageSize: 2,
            next: 2,
            previous: null,
          },
        },
      });
    });

    test('Unaligned page near beginning should return 0 for previous page', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/platforms',
        query: {
          pageSize: '2',
          cursor: '1',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'success',
        data: {
          platforms: JSON.parse(JSON.stringify([platformList[1], platformList[2]])),
          pagination: {
            pageSize: 2,
            next: 3,
            previous: 0,
          },
        },
      });
    });

    test('Retrieve Middle Page of Results', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/platforms',
        query: {
          pageSize: '2',
          cursor: '2',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'success',
        data: {
          platforms: JSON.parse(JSON.stringify([platformList[2], platformList[3]])),
          pagination: {
            pageSize: 2,
            next: 4,
            previous: 0,
          },
        },
      });
    });

    test('Retrieve Last Page of Results when given the cursor', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/platforms',
        query: {
          pageSize: '2',
          cursor: '3',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'success',
        data: {
          platforms: JSON.parse(JSON.stringify([platformList[3], platformList[4]])),
          pagination: {
            pageSize: 2,
            next: 5,
            previous: 1,
          },
        },
      });
    });

    test('Retrieve Last Page of Results', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/platforms',
        query: {
          pageSize: '2',
          cursor: '4',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'success',
        data: {
          platforms: JSON.parse(JSON.stringify([platformList[4]])),
          pagination: {
            pageSize: 2,
            next: null,
            previous: 2,
          },
        },
      });
    });

    test('Retrieve a non-empty platform list with invalid pagination', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/platforms',
        query: {
          pageSize: 'invalidInput',
        },
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({
        status: 'fail',
        message: 'Pagination input is invalid',
      });
    });
  });
});

describe('Retrieve Platform by ID', () => {
  test('retrieving a platform by ID', async () => {
    const createdPlatform = await platformRepo.create('TEST', 2);

    const response = await app.inject({
      method: 'GET',
      url: `/api/platforms/${createdPlatform.id}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'success',
      data: {
        platform: {
          id: createdPlatform.id,
          name: 'TEST',
          assignmentGroupId: createdPlatform.assignmentGroupId,
          createdAt: createdPlatform.createdAt.toISOString(),
          updatedAt: createdPlatform.updatedAt.toISOString(),
        },
      },
    });
  });

  test('retrieving a platform that does not exist', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/platforms/10000000',
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Platform with ID "10000000" not found.',
    });
  });

  test('retrieving a platform with an negative ID returns error', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/platforms/-1',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Platform with an negative ID not found',
    });
  });

  test('retrieving a platform with an non-numeric ID returns error', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/platforms/foobar',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Platform with non-numeric ID not found.',
    });
  });
});

describe('Update Platform', () => {
  test('updating a platform', async () => {
    const createdPlatform = await platformRepo.create('TEST', 2);
    const response = await app.inject({
      method: 'PUT',
      url: `/api/platforms/${createdPlatform.id}`,
      payload: { name: 'NEWTESTNAME', assignmentGroupId: 3 },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'success',
      data: {
        platform: {
          id: createdPlatform.id,
          name: 'NEWTESTNAME',
          assignmentGroupId: 3,
          createdAt: '2022-01-02T12:45:00.000Z',
          updatedAt: '2022-01-02T14:45:00.000Z',
        },
      },
    });
  });

  test('updating a platform that does not exist', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/platforms/10000000',
      payload: { name: 'NEWTESTNAME', assignmentGroupId: 3 },
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Platform with ID "10000000" not found.',
    });
  });

  test('updating a platform with an non-numeric ID returns error', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/platforms/foobar',
      payload: { name: 'NEWTESTNAME', assignmentGroupId: 3 },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Platform with non-numeric ID not found.',
    });
  });

  test('updating a platform with a negative ID returns error', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/platforms/-1',
      payload: { name: 'NEWTESTNAME', assignmentGroupId: 3 },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Platform with an negative ID not found',
    });
  });

  test('updating platform name to an empty string returns invalid input error', async () => {
    const platform = await platformRepo.create('TEST', 2);
    const response = await app.inject({
      method: 'PUT',
      url: `/api/platforms/${platform.id}`,
      payload: {
        name: '',
        assignmentGroupId: 3,
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Platform name must have at least 3 characters',
    });
  });

  test('updating platform name to a string exceed 255 characters', async () => {
    const platform = await platformRepo.create('TEST', 2);
    const response = await app.inject({
      method: 'PUT',
      url: `/api/platforms/${platform.id}`,
      payload: {
        name: 't'.repeat(260),
        assignmentGroupId: 3,
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Platform name should not exceed 255 characters',
    });
  });
});

describe('Delete Platform by ID', () => {
  test('deleting a channel by ID', async () => {
    const createdPlatform = await platformRepo.create('TEST', 2);

    const response = await app.inject({
      method: 'DELETE',
      url: `/api/platforms/${createdPlatform.id}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'success',
    });
  });

  test('deleting a channel with an negative ID returns error', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/platforms/-1',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Platform with an negative ID not found',
    });
  });

  test('deleting a channel with an non-numeric ID returns error', async () => {
    const response = await app.inject({
      method: 'DELETE',
      url: '/api/platforms/foobar',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Platform with non-numeric ID not found.',
    });
  });
});
