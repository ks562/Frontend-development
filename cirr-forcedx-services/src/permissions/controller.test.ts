import request from 'supertest';

import controller from './controller';
import * as repo from './repo';
import { PermissionModel } from '../db';
import { createTestApp } from '../helpers/testHelpers';

jest.mock('./repo');

const mockUpdate = jest.fn();
const mockDestroy = jest.fn();
const mockFindOne = repo.findOne as jest.MockedFunction<typeof repo.findOne>;
const mockFindAll = repo.findAll as jest.MockedFunction<typeof repo.findAll>;
const mockCreate = repo.create as jest.MockedFunction<typeof repo.create>;

const app = createTestApp();
app.use(controller);

describe('controllers/permission', () => {
  beforeEach(() => {
    mockUpdate.mockClear();
    mockDestroy.mockClear();
    mockFindOne.mockClear();
    mockFindAll.mockClear();
    mockCreate.mockClear();

    mockFindOne.mockResolvedValue({
      id: 23,
      name: 'My Permission',
      apiName: 'my_permission',
      description: 'This is my permission',
      rating: 'R',
      notes: 'This is part of a unit test',
      update: mockUpdate,
      destroy: mockDestroy,
    } as unknown as PermissionModel);
    mockFindAll.mockResolvedValue([]);
    mockCreate.mockResolvedValue({} as unknown as PermissionModel);
  });

  describe('listPermissions', () => {
    it('calls findAll with correct parameters', async () => {
      const res = await request(app).get('/permissions').accept('json');

      expect(res.status).toBe(200);
      expect(repo.findAll).toHaveBeenCalledWith({
        attributes: ['id', 'name', 'apiName', 'description', 'rating', 'notes'],
        order: [['apiName', 'ASC']],
      });
    });
  });

  describe('addPermission', () => {
    it('calls create with correct parameters', async () => {
      const res = await request(app)
        .post('/permissions')
        .accept('json')
        .set('Authorization', 'admin')
        .send({
          name: 'name',
          apiName: 'apiName',
          description: 'description',
          rating: 'rating',
          notes: 'notes',
        });

      expect(res.status).toBe(201);
      expect(repo.create).toHaveBeenCalledWith({
        name: 'name',
        apiName: 'apiName',
        description: 'description',
        rating: 'rating',
        notes: 'notes',
      });
    });
  });

  describe('deletePermission', () => {
    it('calls findOne with correct parameters', async () => {
      const res = await request(app)
        .delete('/permissions/23')
        .accept('json')
        .set('Authorization', 'admin');

      expect(res.status).toBe(204);
      expect(repo.findOne).toHaveBeenCalledWith({
        where: { id: 23 },
        attributes: ['id', 'name', 'apiName', 'description', 'rating', 'notes'],
      });
      expect(mockDestroy).toHaveBeenCalled();
    });
  });

  describe('updatePermission', () => {
    it('calls findOne with correct parameters', async () => {
      const res = await request(app)
        .put('/permissions/23')
        .accept('json')
        .set('Authorization', 'admin')
        .send({
          name: 'NEW',
        });

      expect(res.status).toBe(200);
      expect(repo.findOne).toHaveBeenCalledWith({
        where: { id: 23 },
        attributes: ['id', 'name', 'apiName', 'description', 'rating', 'notes'],
      });
      expect(mockUpdate).toHaveBeenCalledWith({
        name: 'NEW',
        apiName: 'my_permission',
        description: 'This is my permission',
        rating: 'R',
        notes: 'This is part of a unit test',
      });
    });
  });

  describe('getPermission', () => {
    it('calls findOne with correct parameters', async () => {
      const res = await request(app)
        .get('/permissions/23')
        .accept('json')
        .set('Authorization', 'admin');

      expect(res.status).toBe(200);
      expect(repo.findOne).toHaveBeenCalledWith({
        where: { id: 23 },
        attributes: ['id', 'name', 'apiName', 'description', 'rating', 'notes'],
      });
    });
  });
});
