import type { Knex } from 'knex';

import type { Platform, PlatformRepo } from '.';
import { NotFoundError } from '../errors';

type PlatformRow = {
  id: number;
  name: string;
  assignment_group_id: number | null;
  created_at: Date;
  updated_at: Date;
};

const mapPlatformRow = (row: PlatformRow): Platform => ({
  id: row.id,
  name: row.name,
  assignmentGroupId: row.assignment_group_id,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export default class PlatformDbRepo implements PlatformRepo {
  private readonly db: Knex;

  constructor(db: Knex) {
    this.db = db;
  }

  async create(platformName: string, assignmentGroupId: number): Promise<Platform> {
    const insertedPlatforms = await this.db<PlatformRow>('platforms').insert(
      { name: platformName, assignment_group_id: assignmentGroupId },
      '*'
    );
    return mapPlatformRow(insertedPlatforms[0]);
  }

  async retrieveAll(pageSize: number, cursor: number): Promise<Platform[]> {
    const rows = await this.db<PlatformRow>('platforms')
      .select()
      .orderBy('name')
      .limit(pageSize)
      .offset(cursor);
    return rows.map(mapPlatformRow);
  }

  async retrieve(id: number): Promise<Platform> {
    const platform = await this.db<PlatformRow>('platforms').first().where({ id });
    if (!platform) {
      throw new NotFoundError(`Platform with ID "${id}" not found.`);
    }
    return mapPlatformRow(platform);
  }

  async update(id: number, newName: string, newAssignmentGroupId: number): Promise<Platform> {
    const updatedPlatforms = await this.db<PlatformRow>('platforms')
      .update({ name: newName, assignment_group_id: newAssignmentGroupId }, '*')
      .where({ id });
    if (updatedPlatforms.length < 1) {
      throw new NotFoundError(`Platform with ID "${id}" not found.`);
    }
    return mapPlatformRow(updatedPlatforms[0]);
  }

  async delete(id: number): Promise<void> {
    await this.db<PlatformRow>('platforms').where({ id }).del();
  }
}
