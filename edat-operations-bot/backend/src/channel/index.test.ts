/* eslint-disable guard-for-in */

import Fastify from 'fastify';

import { Channel, ChannelRepo, channelRoutes } from '.';
import { AssignmentGroupDummyRepo } from '../assignmentGroup/index.test';
import { NotFoundError } from '../errors';
import { DEFAULT_ASSIGNMENT_GROUP } from './ChannelDbRepo';

const then = new Date('2022-01-02T12:45:00Z');
const now = new Date('2022-01-02T14:45:00Z');
const assignmentGroupRepo = new AssignmentGroupDummyRepo();

export class ChannelDummyRepo implements ChannelRepo {
  private storage: Record<number, Channel> = {};
  private nextId = 0;

  create(cid: string, name: string, agId: number): Promise<Channel> {
    const channel = {
      id: this.nextId,
      channelId: cid,
      name,
      assignmentGroupId: agId,
      createdAt: then,
      updatedAt: then,
    };
    this.nextId += 1;
    this.storage[channel.id] = channel;
    return Promise.resolve(channel);
  }

  retrieveAll(pageSize: number, cursor: number): Promise<Channel[]> {
    const result = Object.values(this.storage).slice(cursor, cursor + pageSize);
    return Promise.resolve(result);
  }

  retrieve(id: number): Promise<Channel> {
    const channel = this.storage[id];
    if (!channel) {
      throw new NotFoundError(`Channel with ID "${id}" not found.`);
    }
    return Promise.resolve(channel);
  }

  async retrieveAssignmentGroupByChannelId(channelId: string): Promise<string> {
    const targetedChannel = Object.values(this.storage).filter(
      (channel) => channel.channelId === channelId
    )[0];
    if (!targetedChannel || !targetedChannel.assignmentGroupId) {
      return DEFAULT_ASSIGNMENT_GROUP;
    }
    const assignmentGroupRow = await assignmentGroupRepo.retrieve(
      targetedChannel.assignmentGroupId
    );
    return Promise.resolve(assignmentGroupRow.name);
  }

  async update(
    id: number,
    newCid: string,
    newName: string,
    newAssignmentGroupId: number
  ): Promise<Channel> {
    const channel = await this.retrieve(id);
    const updatedChannel = {
      id: channel.id,
      channelId: newCid,
      name: newName,
      assignmentGroupId: newAssignmentGroupId,
      createdAt: channel.createdAt,
      updatedAt: now,
    };
    this.storage[updatedChannel.id] = updatedChannel;
    return Promise.resolve(updatedChannel);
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
const channelRepo = new ChannelDummyRepo();
app.register(channelRoutes, { channelRepo });

beforeEach(() => {
  channelRepo.clear();
});

describe('Create Channel', () => {
  test('create a channel', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/channels',
      payload: {
        channelId: 'test-channel-id',
        name: 'TESTNAME',
        assignmentGroupId: 2,
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({
      status: 'success',
      data: {
        channel: {
          id: 0,
          channelId: 'test-channel-id',
          name: 'TESTNAME',
          assignmentGroupId: 2,
          createdAt: '2022-01-02T12:45:00.000Z',
          updatedAt: '2022-01-02T12:45:00.000Z',
        },
      },
    });
  });

  test('create a channel with name exceed 255 characters', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/channels',
      payload: {
        channelId: 'test-channel-id',
        name: 's'.repeat(256),
        assignmentGroupId: 2,
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Channel name should not exceed 255 characters',
    });
  });

  test('creating a channel with an empty name returns invalid input error', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/channels',
      payload: {
        channelId: 'test-channel-id',
        name: '',
        assignmentGroupId: 2,
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Channel name must have at least 3 characters',
    });
  });
});

describe('Retrieve Channel List', () => {
  test('retrieving empty channel repo returns empty list', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/channels',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'success',
      data: {
        channels: [],
        pagination: {
          pageSize: 25,
          next: null,
          previous: null,
        },
      },
    });
  });

  test('retrieving a non-empty channel list', async () => {
    const channelList = [
      await channelRepo.create('test-channel-id', 'A', 2),
      await channelRepo.create('test-channel-id', 'B', 2),
      await channelRepo.create('test-channel-id', 'C', 2),
      await channelRepo.create('test-channel-id', 'D', 2),
      await channelRepo.create('test-channel-id', 'E', 2),
    ];

    const response = await app.inject({
      method: 'GET',
      url: '/api/channels',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'success',
      data: {
        channels: JSON.parse(JSON.stringify(channelList)),
        pagination: {
          pageSize: 25,
          next: null,
          previous: null,
        },
      },
    });
  });

  describe('Pagination', () => {
    let channelList: Channel[] = [];

    beforeEach(async () => {
      channelList = [
        await channelRepo.create('test-channel-id', 'A', 2),
        await channelRepo.create('test-channel-id', 'B', 2),
        await channelRepo.create('test-channel-id', 'C', 2),
        await channelRepo.create('test-channel-id', 'D', 2),
        await channelRepo.create('test-channel-id', 'E', 2),
      ];
    });

    test('Retrieve First Page of Results', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/channels',
        query: { pageSize: '2' },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'success',
        data: {
          channels: JSON.parse(JSON.stringify([channelList[0], channelList[1]])),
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
        url: '/api/channels',
        query: {
          pageSize: '2',
          cursor: '1',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'success',
        data: {
          channels: JSON.parse(JSON.stringify([channelList[1], channelList[2]])),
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
        url: '/api/channels',
        query: {
          pageSize: '2',
          cursor: '2',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'success',
        data: {
          channels: JSON.parse(JSON.stringify([channelList[2], channelList[3]])),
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
        url: '/api/channels',
        query: {
          pageSize: '2',
          cursor: '3',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'success',
        data: {
          channels: JSON.parse(JSON.stringify([channelList[3], channelList[4]])),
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
        url: '/api/channels',
        query: {
          pageSize: '2',
          cursor: '4',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'success',
        data: {
          channels: JSON.parse(JSON.stringify([channelList[4]])),
          pagination: {
            pageSize: 2,
            next: null,
            previous: 2,
          },
        },
      });
    });

    test('Retrieve a non-empty channel list with invalid pagination', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/channels',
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

describe('Retrieve Channel by ID', () => {
  test('retrieving a channel by ID', async () => {
    const createdChannel = await channelRepo.create('test-channel-id', 'TEST', 2);

    const response = await app.inject({
      method: 'GET',
      url: `/api/channels/${createdChannel.id}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'success',
      data: {
        channel: {
          id: createdChannel.id,
          channelId: 'test-channel-id',
          name: 'TEST',
          assignmentGroupId: 2,
          createdAt: createdChannel.createdAt.toISOString(),
          updatedAt: createdChannel.updatedAt.toISOString(),
        },
      },
    });
  });

  test('retrieving a channel that does not exist', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/channels/10000000',
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Channel with ID "10000000" not found.',
    });
  });

  test('retrieving a channel with an negative ID returns error', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/channels/-1',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Channel with an negative ID not found',
    });
  });

  test('retrieving a channel with an non-numeric ID returns error', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/channels/foobar',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Channel with non-numeric ID not found.',
    });
  });
});

describe('Update Channel', () => {
  test('updating a channel', async () => {
    const createdChannel = await channelRepo.create('test-channel-id', 'TEST', 2);
    const response = await app.inject({
      method: 'PUT',
      url: `/api/channels/${createdChannel.id}`,
      payload: { channelId: 'new-test-channel-id', name: 'NEWTESTNAME', assignmentGroupId: 3 },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'success',
      data: {
        channel: {
          id: createdChannel.id,
          channelId: 'new-test-channel-id',
          name: 'NEWTESTNAME',
          assignmentGroupId: 3,
          createdAt: '2022-01-02T12:45:00.000Z',
          updatedAt: '2022-01-02T14:45:00.000Z',
        },
      },
    });
  });

  test('updating a channel that does not exist', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/channels/10000000',
      payload: { channelId: 'new-test-channel-id', name: 'NEWTESTNAME', assignmentGroupId: 3 },
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Channel with ID "10000000" not found.',
    });
  });

  test('updating a channel with an non-numeric ID returns error', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/channels/foobar',
      payload: { channelId: 'new-test-channel-id', name: 'NEWTESTNAME', assignmentGroupId: 3 },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Channel with non-numeric ID not found.',
    });
  });

  test('updating a channel with a negative ID returns error', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/channels/-1',
      payload: { channelId: 'new-test-channel-id', name: 'NEWTESTNAME', assignmentGroupId: 3 },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Channel with an negative ID not found',
    });
  });

  test('updating channel name to an empty string returns invalid input error', async () => {
    const channel = await channelRepo.create('test-channel-id', 'TEST', 2);
    const response = await app.inject({
      method: 'PUT',
      url: `/api/channels/${channel.id}`,
      payload: { channelId: 'new-test-channel-id', name: '', assignmentGroupId: 3 },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Channel name must have at least 3 characters',
    });
  });

  test('updating channel name to a string exceed 255 characters', async () => {
    const channel = await channelRepo.create('test-channel-id', 'TEST', 2);
    const response = await app.inject({
      method: 'PUT',
      url: `/api/channels/${channel.id}`,
      payload: {
        channelId: 'new-test-channel-id',
        name: 't'.repeat(260),
        assignmentGroupId: 3,
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Channel name should not exceed 255 characters',
    });
  });
});

describe('Delete Channel by ID', () => {
  test('deleting a channel by ID', async () => {
    const createdAssignmentGroup = await channelRepo.create('test-channel-id', 'TEST', 2);

    const response = await app.inject({
      method: 'DELETE',
      url: `/api/channels/${createdAssignmentGroup.id}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'success',
    });
  });

  test('deleting a channel with an negative ID returns error', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/channels/-1',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Channel with an negative ID not found',
    });
  });

  test('deleting a channel with an non-numeric ID returns error', async () => {
    const response = await app.inject({
      method: 'DELETE',
      url: '/api/channels/foobar',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      status: 'fail',
      message: 'Channel with non-numeric ID not found.',
    });
  });
});
