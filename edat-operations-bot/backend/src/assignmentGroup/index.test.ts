/* eslint-disable no-useless-return */
import Fastify from 'fastify';

import { AssignmentGroup, AssignmentGroupRepo, assignmentGroupRoutes } from '.';
import { NotFoundError } from '../errors';

const then = new Date('2022-01-02T12:45:00Z');
const now = new Date('2022-01-02T14:45:00Z');

export class AssignmentGroupDummyRepo implements AssignmentGroupRepo {
  private storage: Record<number, AssignmentGroup> = {};
  private nextId = 0;

  create(name: string): Promise<AssignmentGroup> {
    const assignmentGroup = {
      id: this.nextId,
      name,
      createdAt: then,
      updatedAt: then,
    };
    this.nextId += 1;
    this.storage[assignmentGroup.id] = assignmentGroup;
    return Promise.resolve(assignmentGroup);
  }

  retrieveAll(pageSize: number, cursor: number): Promise<AssignmentGroup[]> {
    const result = Object.values(this.storage).slice(cursor, cursor + pageSize);
    return Promise.resolve(result);
  }

  retrieve(id: number): Promise<AssignmentGroup> {
    const assignmentGroup = this.storage[id];
    if (!assignmentGroup) {
      throw new NotFoundError(`AssignmentGroup with ID "${id}" not found.`);
    }
    return Promise.resolve(assignmentGroup);
  }

  async update(id: number, newName: string): Promise<AssignmentGroup> {
    const assignmentGroup = await this.retrieve(id);
    const updatedAssignmentGroup = {
      id: assignmentGroup.id,
      name: newName,
      createdAt: assignmentGroup.createdAt,
      updatedAt: now,
    };
    this.storage[updatedAssignmentGroup.id] = updatedAssignmentGroup;
    return Promise.resolve(updatedAssignmentGroup);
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
const assignmentGroupRepo = new AssignmentGroupDummyRepo();
app.register(assignmentGroupRoutes, { assignmentGroupRepo });

beforeEach(() => {
  assignmentGroupRepo.clear();
});

describe('Create Assignment Group', () => {
  test('create a assignment group', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/assignmentGroups',
      payload: {
        name: 'TESTNAME',
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({
      status: 'success',
      data: {
        assignmentGroup: {
          id: 0,
          name: 'TESTNAME',
          createdAt: '2022-01-02T12:45:00.000Z',
          updatedAt: '2022-01-02T12:45:00.000Z',
        },
      },
    });
  });

  test('create a assignment group with name exceed 255 characters', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/assignmentGroups',
      payload: {
        name: 's'.repeat(256),
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Assignment group name should not exceed 255 characters',
    });
  });

  test('creating a assignmentGroup with an empty name returns invalid input error', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/assignmentGroups',
      payload: {
        name: '',
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Assignment group name must have at least 3 characters',
    });
  });
});

describe('Retrieve Assignment Group List', () => {
  test('retrieving empty assignment group repo returns empty list', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/assignmentGroups',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'success',
      data: {
        assignmentGroups: [],
        pagination: {
          pageSize: 25,
          next: null,
          previous: null,
        },
      },
    });
  });

  test('retrieving a non-empty assignment group list', async () => {
    const assignmentGroupList = [
      await assignmentGroupRepo.create('A'),
      await assignmentGroupRepo.create('B'),
      await assignmentGroupRepo.create('C'),
      await assignmentGroupRepo.create('D'),
      await assignmentGroupRepo.create('E'),
    ];

    const response = await app.inject({
      method: 'GET',
      url: '/api/assignmentGroups',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'success',
      data: {
        assignmentGroups: JSON.parse(JSON.stringify(assignmentGroupList)),
        pagination: {
          pageSize: 25,
          next: null,
          previous: null,
        },
      },
    });
  });

  describe('Pagination', () => {
    let assignmentGroupList: AssignmentGroup[] = [];

    beforeEach(async () => {
      assignmentGroupList = [
        await assignmentGroupRepo.create('A'),
        await assignmentGroupRepo.create('B'),
        await assignmentGroupRepo.create('C'),
        await assignmentGroupRepo.create('D'),
        await assignmentGroupRepo.create('E'),
      ];
    });

    test('Retrieve First Page of Results', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/assignmentGroups',
        query: { pageSize: '2' },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'success',
        data: {
          assignmentGroups: JSON.parse(
            JSON.stringify([assignmentGroupList[0], assignmentGroupList[1]])
          ),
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
        url: '/api/assignmentGroups',
        query: {
          pageSize: '2',
          cursor: '1',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'success',
        data: {
          assignmentGroups: JSON.parse(
            JSON.stringify([assignmentGroupList[1], assignmentGroupList[2]])
          ),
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
        url: '/api/assignmentGroups',
        query: {
          pageSize: '2',
          cursor: '2',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'success',
        data: {
          assignmentGroups: JSON.parse(
            JSON.stringify([assignmentGroupList[2], assignmentGroupList[3]])
          ),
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
        url: '/api/assignmentGroups',
        query: {
          pageSize: '2',
          cursor: '3',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'success',
        data: {
          assignmentGroups: JSON.parse(
            JSON.stringify([assignmentGroupList[3], assignmentGroupList[4]])
          ),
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
        url: '/api/assignmentGroups',
        query: {
          pageSize: '2',
          cursor: '4',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'success',
        data: {
          assignmentGroups: JSON.parse(JSON.stringify([assignmentGroupList[4]])),
          pagination: {
            pageSize: 2,
            next: null,
            previous: 2,
          },
        },
      });
    });

    test('Retrieve a non-empty assignment group list with invalid pagination', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/assignmentGroups',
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

describe('Retrieve Assignment Group by ID', () => {
  test('retrieving a assignment group by ID', async () => {
    const createdAssignmentGroup = await assignmentGroupRepo.create('TEST');

    const response = await app.inject({
      method: 'GET',
      url: `/api/assignmentGroups/${createdAssignmentGroup.id}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'success',
      data: {
        assignmentGroup: {
          id: createdAssignmentGroup.id,
          name: 'TEST',
          createdAt: createdAssignmentGroup.createdAt.toISOString(),
          updatedAt: createdAssignmentGroup.updatedAt.toISOString(),
        },
      },
    });
  });

  test('retrieving a assignment group that does not exist', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/assignmentGroups/10000000',
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'AssignmentGroup with ID "10000000" not found.',
    });
  });

  test('retrieving a assignment group with an negative ID returns error', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/assignmentGroups/-1',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Assignment group with an negative ID not found',
    });
  });

  test('retrieving a assignment group with an non-numeric ID returns error', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/assignmentGroups/foobar',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Assignment group with non-numeric ID not found.',
    });
  });
});

describe('Update Assignment Group', () => {
  test('updating a assignment group', async () => {
    const createdAssignmentGroup = await assignmentGroupRepo.create('TEST');
    const response = await app.inject({
      method: 'PUT',
      url: `/api/assignmentGroups/${createdAssignmentGroup.id}`,
      payload: { name: 'NEWTESTNAME' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'success',
      data: {
        assignmentGroup: {
          id: createdAssignmentGroup.id,
          name: 'NEWTESTNAME',
          createdAt: '2022-01-02T12:45:00.000Z',
          updatedAt: '2022-01-02T14:45:00.000Z',
        },
      },
    });
  });

  test('updating a assignment group that does not exist', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/assignmentGroups/10000000',
      payload: { name: 'NEWTESTNAME' },
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'AssignmentGroup with ID "10000000" not found.',
    });
  });

  test('updating a assignment group with an non-numeric ID returns error', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/assignmentGroups/foobar',
      payload: { name: 'NEWTESTNAME' },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Assignment group with non-numeric ID not found.',
    });
  });

  test('updating a assignment group with a negative ID returns error', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/assignmentGroups/-1',
      payload: { name: 'NEWTESTNAME' },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Assignment group with an negative ID not found',
    });
  });

  test('updating assignment group name to an empty string returns invalid input error', async () => {
    const assignmentGroup = await assignmentGroupRepo.create('TEST');
    const response = await app.inject({
      method: 'PUT',
      url: `/api/assignmentGroups/${assignmentGroup.id}`,
      payload: {
        name: '',
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Assignment group name must have at least 3 characters',
    });
  });

  test('updating assignment group name to a string exceed 255 characters', async () => {
    const assignmentGroup = await assignmentGroupRepo.create('TEST');
    const response = await app.inject({
      method: 'PUT',
      url: `/api/assignmentGroups/${assignmentGroup.id}`,
      payload: {
        name: 't'.repeat(260),
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Assignment group name should not exceed 255 characters',
    });
  });
});

describe('Delete Assignment Group by ID', () => {
  test('deleting a assignment group by ID', async () => {
    const createdAssignmentGroup = await assignmentGroupRepo.create('TEST');

    const response = await app.inject({
      method: 'DELETE',
      url: `/api/assignmentGroups/${createdAssignmentGroup.id}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'success',
    });
  });

  test('deleting a assignment group with an negative ID returns error', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/assignmentGroups/-1',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Assignment group with an negative ID not found',
    });
  });

  test('deleting a assignment group with an non-numeric ID returns error', async () => {
    const response = await app.inject({
      method: 'DELETE',
      url: '/api/assignmentGroups/foobar',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Assignment group with non-numeric ID not found.',
    });
  });
});
