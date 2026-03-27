import type { Knex } from 'knex';
import { AssignmentGroup, AssignmentGroupRepo } from '.';
import { NotFoundError } from '../errors';

export type AssignmentGroupRow = {
  id: number;
  name: string;
  created_at: Date;
  updated_at: Date;
};

const mapAssignmentGroupRow = (row: AssignmentGroupRow): AssignmentGroup => ({
  id: row.id,
  name: row.name,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export default class AssignmentGroupDbRepo implements AssignmentGroupRepo {
  private readonly db: Knex;

  constructor(db: Knex) {
    this.db = db;
  }

  async create(name: string): Promise<AssignmentGroup> {
    const insertedAssignmentGroups = await this.db<AssignmentGroupRow>('assignment_groups').insert(
      { name },
      '*'
    );
    return mapAssignmentGroupRow(insertedAssignmentGroups[0]);
  }

  async retrieveAll(pageSize: number, cursor: number): Promise<AssignmentGroup[]> {
    const rows = await this.db<AssignmentGroupRow>('assignment_groups')
      .select()
      .orderBy('name')
      .limit(pageSize)
      .offset(cursor);
    return rows.map(mapAssignmentGroupRow);
  }

  async retrieve(id: number): Promise<AssignmentGroup> {
    const assignmentGroup = await this.db<AssignmentGroupRow>('assignment_groups')
      .first()
      .where({ id });
    if (!assignmentGroup) {
      throw new NotFoundError(`Assignment group with ID "${id}" not found.`);
    }
    return mapAssignmentGroupRow(assignmentGroup);
  }

  async update(id: number, newName: string): Promise<AssignmentGroup> {
    const updatedAssignmentGroups = await this.db<AssignmentGroupRow>('assignment_groups')
      .update({ name: newName }, '*')
      .where({ id });
    if (updatedAssignmentGroups.length < 1) {
      throw new NotFoundError(`Assignment group with ID "${id}" not found.`);
    }
    return mapAssignmentGroupRow(updatedAssignmentGroups[0]);
  }

  async delete(id: number): Promise<void> {
    await this.db<AssignmentGroupRow>('assignment_groups').where({ id }).del();
  }
}
