import request from 'supertest';

import controller from './controller';
import * as repo from './repo';
import { ApplicationModel, CheckmarxExceptionModel } from '../db';
import { createTestApp } from '../helpers/testHelpers';

jest.mock('./repo');

const mockUpdate = jest.fn();
const mockDestroy = jest.fn();
const mockFindOne = repo.findOne as jest.MockedFunction<typeof repo.findOne>;
const mockFindAll = repo.findAll as jest.MockedFunction<typeof repo.findAll>;
const mockCreate = repo.create as jest.MockedFunction<typeof repo.create>;
const mockFindForApp = repo.findForApp as jest.MockedFunction<typeof repo.findForApp>;

const app = createTestApp();
app.use(controller);

beforeEach(() => {
  mockUpdate.mockClear();
  mockDestroy.mockClear();
  mockFindOne.mockClear();
  mockFindAll.mockClear();
  mockCreate.mockClear();
  mockFindForApp.mockClear();

  mockFindOne.mockResolvedValue({
    id: 23,
    applicationId: 12,
    queryName: 'Test Query',
    file: 'MyObject.cls',
    line: '.*',
    column: '.*',
    justification: 'Unit testing',
    approvedBy: 'Carol Example',
    expiresAt: new Date('2099-01-01T12:34:56Z'),
    update: mockUpdate,
    destroy: mockDestroy,
  } as unknown as CheckmarxExceptionModel);
  mockFindAll.mockResolvedValue([]);
  mockCreate.mockResolvedValue({} as unknown as CheckmarxExceptionModel);
  mockFindForApp.mockResolvedValue({
    app: { name: 'TEST' } as ApplicationModel,
    checkmarxExceptions: [] as CheckmarxExceptionModel[],
  });
});

describe('Create Checkmarx Exception', () => {
  test('create Checkmarx exception', async () => {
    const res = await request(app)
      .post('/applications/TEST/checkmarx-exceptions')
      .accept('json')
      .set('Authorization', 'admin')
      .send({
        queryName: 'name',
        file: 'file',
        line: '20',
        column: '39',
        justification: 'justification',
        expiresAt: '2018-01-02T12:34:56Z',
      });

    expect(res.status).toBe(201);
    expect(repo.create).toHaveBeenCalledWith({
      appName: 'TEST',
      queryName: 'name',
      file: 'file',
      line: '20',
      column: '39',
      justification: 'justification',
      approvedBy: 'Carol Example',
      expiresAt: new Date('2018-01-02T12:34:56Z'),
    });
  });

  test('non-admins cannot create Checkmarx exceptions', async () => {
    const res = await request(app)
      .post('/applications/TEST/checkmarx-exceptions')
      .accept('json')
      .set('Authorization', 'developer')
      .send({
        queryName: 'name',
        file: 'file',
        line: '20',
        column: '39',
        justification: 'justification',
        expiresAt: '2018-01-02T12:34:56Z',
      });

    expect(res.status).toBe(403);
    expect(repo.create).not.toHaveBeenCalled();
  });
});

describe('Retrieve Checkmarx Exceptions', () => {
  test('list Checkmarx exceptions', async () => {
    const res = await request(app).get('/checkmarx-exceptions').accept('json');

    expect(res.status).toBe(200);
    expect(repo.findAll).toHaveBeenCalledWith({
      attributes: [
        'id',
        'applicationId',
        'queryName',
        'file',
        'line',
        'column',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
    });
  });

  test('list checkmarx exceptions for an application', async () => {
    const res = await request(app).get('/applications/TEST/checkmarx-exceptions').accept('json');

    expect(res.status).toBe(200);
    expect(repo.findForApp).toHaveBeenCalledWith('TEST');
  });

  test('get Checkmarx exception', async () => {
    const res = await request(app).get('/checkmarx-exceptions/23').accept('json');

    expect(res.status).toEqual(200);
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { id: 23 },
      attributes: [
        'id',
        'applicationId',
        'queryName',
        'file',
        'line',
        'column',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
      include: {
        model: ApplicationModel,
        as: 'application',
      },
    });
  });
});

describe('Update Checkmarx Exception', () => {
  test('update Checkmarx exception', async () => {
    const res = await request(app)
      .put('/checkmarx-exceptions/23')
      .accept('json')
      .set('Authorization', 'admin')
      .send({
        queryName: 'NEW',
      });

    expect(res.status).toBe(200);
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { id: 23 },
      attributes: [
        'id',
        'queryName',
        'file',
        'line',
        'column',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
    });
    expect(mockUpdate).toHaveBeenCalledWith({
      queryName: 'NEW',
      file: 'MyObject.cls',
      line: '.*',
      column: '.*',
      justification: 'Unit testing',
      approvedBy: 'Carol Example',
      expiresAt: new Date('2099-01-01T12:34:56Z'),
    });
  });

  test('update Checkmarx exception expiration date', async () => {
    const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const res = await request(app)
      .put('/checkmarx-exceptions/23')
      .accept('json')
      .set('Authorization', 'admin')
      .send({
        expiresAt: in30Days.toISOString(),
      });

    expect(res.status).toBe(200);
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { id: 23 },
      attributes: [
        'id',
        'queryName',
        'file',
        'line',
        'column',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
    });
    expect(mockUpdate).toHaveBeenCalledWith({
      queryName: 'Test Query',
      file: 'MyObject.cls',
      line: '.*',
      column: '.*',
      justification: 'Unit testing',
      approvedBy: 'Carol Example',
      expiresAt: in30Days,
    });
  });

  test('non-admins cannot update Checkmarx exception', async () => {
    const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const res = await request(app)
      .put('/checkmarx-exceptions/23')
      .accept('json')
      .set('Authorization', 'developer')
      .send({
        expiresAt: in30Days.toISOString(),
      });

    expect(res.status).toBe(403);
    expect(repo.findOne).not.toHaveBeenCalled();
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});

describe('Delete Checkmarx Exception', () => {
  test('delete Checkmarx exception', async () => {
    const res = await request(app)
      .delete('/checkmarx-exceptions/23')
      .accept('json')
      .set('Authorization', 'admin');

    expect(res.status).toBe(204);
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { id: 23 },
      attributes: [
        'id',
        'applicationId',
        'queryName',
        'file',
        'line',
        'column',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
      include: {
        model: ApplicationModel,
        as: 'application',
      },
    });
    expect(mockDestroy).toHaveBeenCalled();
  });

  test('non-admins cannot delete Checkmarx exceptions', async () => {
    const res = await request(app)
      .delete('/checkmarx-exceptions/23')
      .accept('json')
      .set('Authorization', 'developer');

    expect(res.status).toBe(403);
    expect(repo.findOne).not.toHaveBeenCalled();
    expect(mockDestroy).not.toHaveBeenCalled();
  });
});
