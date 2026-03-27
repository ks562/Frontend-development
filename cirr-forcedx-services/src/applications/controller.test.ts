import request from 'supertest';

import controller from './controller';
import * as repo from './repo';
import { CodeRepositoryModel } from '../codeRepositories/models';
import { ApplicationModel, ExceptionModel, ExceptionTypeModel } from '../db';
import { createTestApp } from '../helpers/testHelpers';

jest.mock('./repo');

const mockFindOne = repo.findOne as jest.MockedFunction<typeof repo.findOne>;
const mockFindAll = repo.findAll as jest.MockedFunction<typeof repo.findAll>;
const mockCreate = repo.create as jest.MockedFunction<typeof repo.create>;
const mockAppUpdate = jest.fn();
const mockAppDestroy = jest.fn();

const app = createTestApp();
app.use(controller);

beforeEach(() => {
  mockAppUpdate.mockClear();
  mockAppDestroy.mockClear();
  mockFindOne.mockClear();
  mockFindAll.mockClear();
  mockCreate.mockClear();

  mockFindOne.mockResolvedValue({
    id: 1,
    name: 'TEST',
    update: mockAppUpdate,
    destroy: mockAppDestroy,
  } as unknown as ApplicationModel);
  mockFindAll.mockResolvedValue([]);
  mockCreate.mockResolvedValue({
    id: 1,
    name: 'TEST',
  } as unknown as ApplicationModel);
});

test('create application', async () => {
  const res = await request(app)
    .post('/applications')
    .accept('json')
    .set('Authorization', 'admin')
    .send({
      name: 'name',
    });

  expect(res.status).toBe(201);
  expect(repo.create).toHaveBeenCalledWith({ name: 'name' });
});

test('list applications', async () => {
  const res = await request(app).get('/applications').accept('json');

  expect(res.status).toBe(200);
  expect(repo.findAll).toHaveBeenCalledWith({
    attributes: ['id', 'name'],
    order: [['name', 'ASC']],
  });
});

test('get application by name', async () => {
  const res = await request(app).get('/applications/TEST').accept('json');

  expect(res.status).toBe(200);
  expect(repo.findOne).toHaveBeenCalledWith({
    where: { name: 'TEST' },
    attributes: ['id', 'name'],
    include: {
      model: CodeRepositoryModel,
      as: 'codeRepositories',
    },
  });
});

test('list exceptions for an application', async () => {
  const res = await request(app).get('/applications/TEST/exceptions').accept('json');

  expect(res.status).toBe(200);
  expect(repo.findOne).toHaveBeenCalledWith({
    where: { name: 'TEST' },
    include: {
      model: ExceptionModel,
      as: 'exceptions',
      include: [
        {
          model: ExceptionTypeModel,
          as: 'exceptionType',
        },
      ],
    },
    order: [
      ['exceptions', 'exceptionType', 'name', 'ASC'],
      ['exceptions', 'name', 'ASC'],
    ],
  });
});

test('update application', async () => {
  const res = await request(app)
    .put('/applications/TEST')
    .accept('json')
    .set('Authorization', 'admin')
    .send({ name: 'NEW' });

  expect(res.status).toBe(200);
  expect(repo.findOne).toHaveBeenCalledWith({
    where: { name: 'TEST' },
    attributes: ['id', 'name'],
  });
  expect(mockAppUpdate).toHaveBeenCalledWith({ name: 'NEW' });
});

test('delete application', async () => {
  const res = await request(app)
    .delete('/applications/TEST')
    .accept('json')
    .set('Authorization', 'admin');

  expect(res.status).toBe(204);
  expect(repo.findOne).toHaveBeenCalledWith({
    where: { name: 'TEST' },
    attributes: ['id', 'name'],
  });
  expect(mockAppDestroy).toHaveBeenCalled();
});
