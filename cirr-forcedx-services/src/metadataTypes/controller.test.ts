import request from 'supertest';

import controller from './controller';
import * as repo from './repo';
import { MetadataTypeModel } from '../db';
import { createTestApp } from '../helpers/testHelpers';

jest.mock('./repo');

const mockUpdate = jest.fn();
const mockDestroy = jest.fn();
const mockFindOne = repo.findOne as jest.MockedFunction<typeof repo.findOne>;
const mockFindAll = repo.findAll as jest.MockedFunction<typeof repo.findAll>;
const mockCreate = repo.create as jest.MockedFunction<typeof repo.create>;

const app = createTestApp();
app.use(controller);

describe('Metadata Type Controller', () => {
  beforeEach(() => {
    mockUpdate.mockClear();
    mockDestroy.mockClear();
    mockFindOne.mockClear();
    mockFindAll.mockClear();
    mockCreate.mockClear();

    mockFindOne.mockResolvedValue({
      id: 23,
      name: 'MyMetadata',
      directoryName: 'dir',
      suffix: 'cls',
      hasMetaFile: true,
      inFolder: true,
      children: '',
      update: mockUpdate,
      destroy: mockDestroy,
    } as unknown as MetadataTypeModel);
    mockFindAll.mockResolvedValue([]);
    mockCreate.mockResolvedValue({} as unknown as MetadataTypeModel);
  });

  test('list metadata types', async () => {
    const res = await request(app).get('/metadata-types').accept('json');

    expect(res.status).toBe(200);
    expect(repo.findAll).toHaveBeenCalledWith({
      attributes: ['id', 'name', 'directoryName', 'suffix', 'hasMetaFile', 'inFolder', 'children'],
      order: [['name', 'ASC']],
    });
  });

  it('create metadata type', async () => {
    const res = await request(app)
      .post('/metadata-types')
      .accept('json')
      .set('Authorization', 'admin')
      .send({
        name: 'name',
        directoryName: 'dir',
        suffix: 'suffix',
        hasMetaFile: true,
        inFolder: false,
        children: 'children',
      });

    expect(res.status).toBe(201);
    expect(repo.create).toHaveBeenCalledWith({
      name: 'name',
      directoryName: 'dir',
      suffix: 'suffix',
      hasMetaFile: true,
      inFolder: false,
      children: 'children',
    });
  });

  test('find metadata type by name', async () => {
    const res = await request(app).get('/metadata-types/MyMetadata').accept('json');

    expect(res.status).toBe(200);
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { name: 'MyMetadata' },
      attributes: ['id', 'name', 'directoryName', 'suffix', 'hasMetaFile', 'inFolder', 'children'],
    });
  });

  test('update metadata type', async () => {
    const res = await request(app)
      .put('/metadata-types/MyMetadata')
      .accept('json')
      .set('Authorization', 'admin')
      .send({ directoryName: 'NEW' });

    expect(res.status).toBe(200);
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { name: 'MyMetadata' },
      attributes: ['id', 'name', 'directoryName', 'suffix', 'hasMetaFile', 'inFolder', 'children'],
    });
    expect(mockUpdate).toHaveBeenCalledWith({
      name: 'MyMetadata',
      directoryName: 'NEW',
      suffix: 'cls',
      hasMetaFile: false,
      inFolder: false,
      children: '',
    });
  });

  it('calls findOne with correct parameters', async () => {
    const res = await request(app)
      .delete('/metadata-types/MyMetadata')
      .accept('json')
      .set('Authorization', 'admin');

    expect(res.status).toBe(204);
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { name: 'MyMetadata' },
      attributes: ['id', 'name', 'directoryName', 'suffix', 'hasMetaFile', 'inFolder', 'children'],
    });
    expect(mockDestroy).toHaveBeenCalled();
  });
});
