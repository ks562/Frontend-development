import request from 'supertest';

import controller from './controller';
import * as repo from './repo';
import { RegexTemplateModel, RegexTemplateTypeModel } from '../db';
import { createTestApp } from '../helpers/testHelpers';

jest.mock('./repo');

const mockUpdate = jest.fn();
const mockDestroy = jest.fn();
const mockFindOne = repo.findOne as jest.MockedFunction<typeof repo.findOne>;
const mockFindAll = repo.findAll as jest.MockedFunction<typeof repo.findAll>;
const mockCreate = repo.create as jest.MockedFunction<typeof repo.create>;
const mockFindOneTemplateType = repo.findOneTemplateType as jest.MockedFunction<
  typeof repo.findOneTemplateType
>;
const mockFindAllTemplateTypes = repo.findAllTemplateTypes as jest.MockedFunction<
  typeof repo.findAllTemplateTypes
>;
const mockCreateTemplateType = repo.createTemplateType as jest.MockedFunction<
  typeof repo.createTemplateType
>;

const app = createTestApp();
app.use(controller);

describe('Regex Template Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockFindOne.mockResolvedValue({
      id: 23,
      regexTemplateTypeId: 3,
      pattern: '^TEST_.*',
      description: 'This is a unit test',
      approvedBy: 'Carol Example',
      update: mockUpdate,
      destroy: mockDestroy,
    } as unknown as RegexTemplateModel);
    mockFindAll.mockResolvedValue([]);
    mockCreate.mockResolvedValue({} as unknown as RegexTemplateModel);
    mockFindOneTemplateType.mockResolvedValue({
      id: 3,
      name: 'TestType',
      update: mockUpdate,
      destroy: mockDestroy,
    } as unknown as RegexTemplateTypeModel);
    mockFindAllTemplateTypes.mockResolvedValue([]);
    mockCreateTemplateType.mockResolvedValue({} as unknown as RegexTemplateTypeModel);
  });

  test('create regex template', async () => {
    const res = await request(app)
      .post('/regex-templates')
      .accept('json')
      .set('Authorization', 'admin')
      .send({
        regexTemplateTypeId: 89,
        pattern: 'pattern',
        description: 'description',
        approvedBy: 'approvedBy',
      });

    expect(res.status).toBe(201);
    expect(repo.create).toHaveBeenCalledWith({
      regexTemplateTypeId: 89,
      pattern: 'pattern',
      description: 'description',
      approvedBy: 'approvedBy',
    });
  });

  test('list regex templates', async () => {
    const res = await request(app).get('/regex-templates').accept('json');

    expect(res.status).toBe(200);
    expect(repo.findAll).toHaveBeenCalledWith({
      attributes: ['id', 'regexTemplateTypeId', 'pattern', 'description', 'approvedBy'],
    });
  });

  test('list regex templates of a particular type', async () => {
    const res = await request(app)
      .get('/regex-templates')
      .accept('json')
      .query({ type: 'profilePatterns' });

    expect(res.status).toBe(200);
    expect(repo.findOneTemplateType).toHaveBeenCalledWith({
      where: { name: 'profilePatterns' },
      include: {
        model: RegexTemplateModel,
        as: 'regexTemplates',
      },
    });
  });

  test('get regex template by ID', async () => {
    const res = await request(app).get('/regex-templates/23').accept('json');

    expect(res.status).toBe(200);
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { id: 23 },
      attributes: ['id', 'regexTemplateTypeId', 'pattern', 'description', 'approvedBy'],
    });
  });

  test('update regex template', async () => {
    const res = await request(app)
      .put('/regex-templates/23')
      .accept('json')
      .set('Authorization', 'admin')
      .send({
        pattern: 'NEW',
      });

    expect(res.status).toBe(200);
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { id: 23 },
      attributes: ['id', 'regexTemplateTypeId', 'pattern', 'description', 'approvedBy'],
    });
    expect(mockUpdate).toHaveBeenCalledWith({
      pattern: 'NEW',
      description: 'This is a unit test',
      approvedBy: 'Carol Example',
    });
  });

  test('delete regex template', async () => {
    const res = await request(app)
      .delete('/regex-templates/23')
      .accept('json')
      .set('Authorization', 'admin');

    expect(res.status).toBe(204);
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { id: 23 },
      attributes: ['id', 'regexTemplateTypeId', 'pattern', 'description', 'approvedBy'],
    });
    expect(mockDestroy).toHaveBeenCalled();
  });

  test('create regex template type', async () => {
    const res = await request(app)
      .post('/regex-template-types')
      .accept('json')
      .set('Authorization', 'admin')
      .send({ name: 'name' });

    expect(res.status).toBe(201);
    expect(repo.createTemplateType).toHaveBeenCalledWith({
      name: 'name',
    });
  });

  test('list regex template types', async () => {
    const res = await request(app).get('/regex-template-types').accept('json');

    expect(res.status).toBe(200);
    expect(repo.findAllTemplateTypes).toHaveBeenCalledWith({ attributes: ['id', 'name'] });
  });

  test('get regex teplate type by ID', async () => {
    const res = await request(app).get('/regex-template-types/3').accept('json');

    expect(res.status).toBe(200);
    expect(repo.findOneTemplateType).toHaveBeenCalledWith({
      where: { id: 3 },
      attributes: ['id', 'name'],
    });
  });

  test('update regex template type', async () => {
    const res = await request(app)
      .put('/regex-template-types/3')
      .accept('json')
      .set('Authorization', 'admin')
      .send({ name: 'NEW' });

    expect(res.status).toBe(200);
    expect(repo.findOneTemplateType).toHaveBeenCalledWith({
      where: { id: 3 },
      attributes: ['id', 'name'],
    });
    expect(mockUpdate).toHaveBeenCalledWith({ name: 'NEW' });
  });

  test('delete regex template type', async () => {
    const res = await request(app)
      .delete('/regex-template-types/3')
      .accept('json')
      .set('Authorization', 'admin');

    expect(res.status).toBe(204);
    expect(repo.findOneTemplateType).toHaveBeenCalledWith({
      where: { id: 3 },
      attributes: ['id', 'name'],
    });
    expect(mockDestroy).toHaveBeenCalled();
  });
});
