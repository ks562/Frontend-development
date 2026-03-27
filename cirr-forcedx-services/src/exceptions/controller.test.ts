import request from 'supertest';

import controller from './controller';
import * as repo from './repo';
import { ExceptionModel, ExceptionTypeModel } from '../db';
import { createTestApp } from '../helpers/testHelpers';

jest.mock('./repo');

const mockUpdate = jest.fn();
const mockDestroy = jest.fn();
const mockFindOne = repo.findOne as jest.MockedFunction<typeof repo.findOne>;
const mockFindAll = repo.findAll as jest.MockedFunction<typeof repo.findAll>;
const mockCreate = repo.create as jest.MockedFunction<typeof repo.create>;

const mockFindOneExceptionType = repo.findOneExceptionType as jest.MockedFunction<
  typeof repo.findOneExceptionType
>;
const mockFindAllExceptionTypes = repo.findAllExceptionTypes as jest.MockedFunction<
  typeof repo.findAllExceptionTypes
>;
const mockCreateExceptionType = repo.createExceptionType as jest.MockedFunction<
  typeof repo.createExceptionType
>;

const app = createTestApp();
app.use(controller);

describe('Exception Routes', () => {
  beforeEach(() => {
    mockUpdate.mockClear();
    mockDestroy.mockClear();
    mockFindOne.mockClear();
    mockFindAll.mockClear();
    mockCreate.mockClear();

    mockFindOne.mockResolvedValue({
      id: 23,
      applicationId: 12,
      exceptionTypeId: 2,
      name: 'MyObject',
      justification: 'Unit Test',
      approvedBy: 'Bob Example',
      expiresAt: null,
      update: mockUpdate,
      destroy: mockDestroy,
    } as unknown as ExceptionModel);
    mockFindAll.mockResolvedValue([]);
    mockCreate.mockResolvedValue({} as unknown as ExceptionModel);
  });

  test('create exception', async () => {
    const res = await request(app)
      .post('/exceptions')
      .accept('json')
      .set('Authorization', 'admin')
      .send({
        applicationId: 10,
        exceptionTypeId: 400,
        name: 'exception',
        justification: 'justification',
        approvedBy: 'approvedBy',
        expiresAt: '2018-01-02T12:34:56Z',
      });

    expect(res.status).toBe(201);
    expect(repo.create).toHaveBeenCalledWith({
      applicationId: 10,
      exceptionTypeId: 400,
      name: 'exception',
      justification: 'justification',
      approvedBy: 'approvedBy',
      expiresAt: new Date('2018-01-02T12:34:56Z'),
    });
  });

  test('list exceptions', async () => {
    const res = await request(app).get('/exceptions').accept('json');

    expect(res.status).toBe(200);
    expect(repo.findAll).toHaveBeenCalledWith({
      attributes: [
        'id',
        'applicationId',
        'exceptionTypeId',
        'name',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
    });
  });

  test('get exception by ID', async () => {
    const res = await request(app).get('/exceptions/23').accept('json');

    expect(res.status).toBe(200);
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { id: 23 },
      attributes: [
        'id',
        'applicationId',
        'exceptionTypeId',
        'name',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
    });
  });

  test('update exception', async () => {
    const res = await request(app)
      .put('/exceptions/23')
      .accept('json')
      .set('Authorization', 'admin')
      .send({
        name: 'NEW',
      });

    expect(res.status).toBe(200);
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { id: 23 },
      attributes: [
        'id',
        'applicationId',
        'exceptionTypeId',
        'name',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
    });
    expect(mockUpdate).toHaveBeenCalledWith({
      name: 'NEW',
      justification: 'Unit Test',
      approvedBy: 'Bob Example',
      expiresAt: null,
    });
  });

  test('delete exception', async () => {
    const res = await request(app)
      .delete('/exceptions/23')
      .accept('json')
      .set('Authorization', 'admin');

    expect(res.status).toBe(204);
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { id: 23 },
      attributes: [
        'id',
        'applicationId',
        'exceptionTypeId',
        'name',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
    });
    expect(mockDestroy).toHaveBeenCalled();
  });
});

describe('Exception Type Routes', () => {
  beforeEach(() => {
    mockUpdate.mockClear();
    mockDestroy.mockClear();
    mockFindOneExceptionType.mockClear();
    mockFindAllExceptionTypes.mockClear();
    mockCreateExceptionType.mockClear();

    mockFindOneExceptionType.mockResolvedValue({
      id: 2,
      name: 'GlobalObject',
      update: mockUpdate,
      destroy: mockDestroy,
    } as unknown as ExceptionTypeModel);
    mockFindAllExceptionTypes.mockResolvedValue([]);
    mockCreateExceptionType.mockResolvedValue({} as unknown as ExceptionTypeModel);
  });

  test('create exception type', async () => {
    const res = await request(app)
      .post('/exception-types')
      .accept('json')
      .set('Authorization', 'admin')
      .send({
        name: 'FieldSet',
      });

    expect(res.status).toBe(201);
    expect(repo.createExceptionType).toHaveBeenCalledWith({
      name: 'FieldSet',
    });
  });

  test('list exception types', async () => {
    const res = await request(app).get('/exception-types').accept('json');

    expect(res.status).toBe(200);
    expect(repo.findAllExceptionTypes).toHaveBeenCalledWith({ attributes: ['id', 'name'] });
  });

  test('get exception type by ID', async () => {
    const res = await request(app).get('/exception-types/12').accept('json');

    expect(res.status).toBe(200);
    expect(repo.findOneExceptionType).toHaveBeenCalledWith({
      where: { id: 12 },
      attributes: ['id', 'name'],
    });
  });

  test('update exception type', async () => {
    const res = await request(app)
      .put('/exception-types/12')
      .accept('json')
      .set('Authorization', 'admin')
      .send({
        name: 'NEW',
      });

    expect(res.status).toBe(200);
    expect(repo.findOneExceptionType).toHaveBeenCalledWith({
      where: { id: 12 },
      attributes: ['id', 'name'],
    });
    expect(mockUpdate).toHaveBeenCalledWith({ name: 'NEW' });
  });

  test('delete exception type', async () => {
    const res = await request(app)
      .delete('/exception-types/12')
      .accept('json')
      .set('Authorization', 'admin');

    expect(res.status).toBe(204);
    expect(repo.findOneExceptionType).toHaveBeenCalledWith({
      where: { id: 12 },
      attributes: ['id', 'name'],
    });
    expect(mockDestroy).toHaveBeenCalled();
  });
});
