// import { Injectable } from '@nestjs/common';
// import { DataSource, QueryRunner } from 'typeorm';
// import { CreateTodoDto,UpdateTodoDto } from './dto/todo.dto';

// @Injectable()
// export class TodosService {
//   constructor(private dataSource: DataSource) {}

//   // CREATE
//   async create(createTodoDto: CreateTodoDto) {
//     const queryRunner = this.dataSource.createQueryRunner();
//     await queryRunner.connect();
//     await queryRunner.startTransaction();

//     try {
//       const { title, description } = createTodoDto;
//       const result = await queryRunner.query(
//         `INSERT INTO todos (title, description) VALUES (?, ?)`,
//         [title, description]
//       );
//       await queryRunner.commitTransaction();
//       return { id: result.insertId, title, description, completed: 0 };
//     } catch (err) {
//       await queryRunner.rollbackTransaction();
//       throw err;
//     } finally {
//       await queryRunner.release();
//     }
//   }

//   // READ ALL
//   async findAll() {
//     const queryRunner = this.dataSource.createQueryRunner();
//     await queryRunner.connect();

//     try {
//       const todos = await queryRunner.query(`SELECT * FROM todos`);
//       return todos;
//     } finally {
//       await queryRunner.release();
//     }
//   }

//   // READ ONE
//   async findOne(id: number) {
//     const queryRunner = this.dataSource.createQueryRunner();
//     await queryRunner.connect();

//     try {
//       const todo = await queryRunner.query(`SELECT * FROM todos WHERE id = ?`, [id]);
//       if (todo.length === 0) throw new Error('Todo not found');
//       return todo[0];
//     } finally {
//       await queryRunner.release();
//     }
//   }

//   // UPDATE
//   // async update(id: number, updateTodoDto: UpdateTodoDto) {
//   //   const queryRunner = this.dataSource.createQueryRunner();
//   //   await queryRunner.connect();
//   //   await queryRunner.startTransaction();

//   //   try {
//   //     const fields = [];
//   //     const values = [];

//   //     if (updateTodoDto.title !== undefined) {
//   //       fields.push('title = ?');
//   //       values.push(updateTodoDto.title);
//   //     }
//   //     if (updateTodoDto.description !== undefined) {
//   //       fields.push('description = ?');
//   //       values.push(updateTodoDto.description);
//   //     }
//   //     if (updateTodoDto.completed !== undefined) {
//   //       fields.push('completed = ?');
//   //       values.push(updateTodoDto.completed ? 1 : 0);
//   //     }

//   //     values.push(id);

//   //     await queryRunner.query(
//   //       `UPDATE todos SET ${fields.join(', ')} WHERE id = ?`,
//   //       values
//   //     );

//   //     await queryRunner.commitTransaction();

//   //     return this.findOne(id);
//   //   } catch (err) {
//   //     await queryRunner.rollbackTransaction();
//   //     throw err;
//   //   } finally {
//   //     await queryRunner.release();
//   //   }
//   // }

//   // DELETE
//   async remove(id: number) {
//     const queryRunner = this.dataSource.createQueryRunner();
//     await queryRunner.connect();
//     await queryRunner.startTransaction();

//     try {
//       await queryRunner.query(`DELETE FROM todos WHERE id = ?`, [id]);
//       await queryRunner.commitTransaction();
//       return { message: `Todo ${id} deleted successfully` };
//     } catch (err) {
//       await queryRunner.rollbackTransaction();
//       throw err;
//     } finally {
//       await queryRunner.release();
//     }
//   }
// }



// src/todo/todo.service.ts
import { Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { DataSource, QueryRunner } from 'typeorm';
import {
  CreateTodoDto,
  UpdateTodoDto,
  CreateSubtaskDto,
  UpdateSubtaskDto,
} from './dto/todo.dto';

@Injectable()
export class TodosService {
  constructor(private dataSource: DataSource) {}

  // Helper to map raw rows to structured todos with subtasks
  private mapRowsToTodos(rows: any[]) {
    const todosMap: Record<number, any> = {};
    for (const r of rows) {
      const tid = r.todo_id;
      if (!todosMap[tid]) {
        todosMap[tid] = {
          id: tid,
          title: r.todo_title,
          description: r.todo_description ?? null,
          completed: !!r.todo_completed,
          created_at: r.todo_created_at,
          updated_at: r.todo_updated_at,
          subtasks: [],
        };
      }
      if (r.subtask_id) {
        todosMap[tid].subtasks.push({
          id: r.subtask_id,
          title: r.subtask_title,
          completed: !!r.subtask_completed,
          created_at: r.subtask_created_at,
          updated_at: r.subtask_updated_at,
        });
      }
    }
    return Object.values(todosMap);
  }

  // CREATE TODO
  async create(createTodoDto: CreateTodoDto) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const { title, description = null } = createTodoDto;
      const result: any = await queryRunner.query(
        `INSERT INTO todos (title, description) VALUES (?, ?)`,
        [title, description]
      );
      await queryRunner.commitTransaction();

      const insertId = result.insertId;
      const created = await this.findOne(insertId); // reuse findOne to return consistent shape
      return created;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(err.message || 'Failed to create todo');
    } finally {
      await queryRunner.release();
    }
  }

  // FIND ALL (with subtasks)
  async findAll() {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();

    try {
      const rows = await queryRunner.query(
        `SELECT 
           t.id AS todo_id, t.title AS todo_title, t.description AS todo_description, t.completed AS todo_completed, t.created_at AS todo_created_at, t.updated_at AS todo_updated_at,
           s.id AS subtask_id, s.title AS subtask_title, s.completed AS subtask_completed, s.created_at AS subtask_created_at, s.updated_at AS subtask_updated_at
         FROM todos t
         LEFT JOIN subtasks s ON s.todo_id = t.id
         ORDER BY t.id ASC, s.id ASC`
      );
      return this.mapRowsToTodos(rows);
    } finally {
      await queryRunner.release();
    }
  }

  // FIND ONE (with subtasks)
  async findOne(id: number) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();

    try {
      const rows = await queryRunner.query(
        `SELECT 
           t.id AS todo_id, t.title AS todo_title, t.description AS todo_description, t.completed AS todo_completed, t.created_at AS todo_created_at, t.updated_at AS todo_updated_at,
           s.id AS subtask_id, s.title AS subtask_title, s.completed AS subtask_completed, s.created_at AS subtask_created_at, s.updated_at AS subtask_updated_at
         FROM todos t
         LEFT JOIN subtasks s ON s.todo_id = t.id
         WHERE t.id = ?
         ORDER BY s.id ASC`,
        [id]
      );

      if (!rows || rows.length === 0) {
        // check if todo exists without subtasks
        const exists = await queryRunner.query(`SELECT * FROM todos WHERE id = ?`, [id]);
        if (!exists || exists.length === 0) throw new NotFoundException('Todo not found');
      }

      const todos = this.mapRowsToTodos(rows);
      return todos[0] ?? null;
    } finally {
      await queryRunner.release();
    }
  }

  // UPDATE TODO (partial)
  async update(id: number, dto: UpdateTodoDto) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      // build SET dynamically
      const sets: string[] = [];
      const params: any[] = [];
      if (dto.title !== undefined) {
        sets.push('title = ?');
        params.push(dto.title);
      }
      if (dto.description !== undefined) {
        sets.push('description = ?');
        params.push(dto.description);
      }
      if (dto.completed !== undefined) {
        sets.push('completed = ?');
        params.push(dto.completed ? 1 : 0);
      }
      if (sets.length === 0) {
        await queryRunner.commitTransaction();
        return this.findOne(id);
      }
      params.push(id);
      const sql = `UPDATE todos SET ${sets.join(', ')} WHERE id = ?`;
      const res: any = await queryRunner.query(sql, params);

      await queryRunner.commitTransaction();

      // ensure exists
      const updated = await this.findOne(id);
      return updated;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(err.message || 'Failed to update todo');
    } finally {
      await queryRunner.release();
    }
  }

  // TOGGLE TODO (convenience)
  async toggleTodo(id: number, completed: boolean) {
    return this.update(id, { completed });
  }

  // DELETE TODO
  async remove(id: number) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      // delete subtasks will cascade if FK with ON DELETE CASCADE; still safe to delete directly
      await queryRunner.query(`DELETE FROM todos WHERE id = ?`, [id]);
      await queryRunner.commitTransaction();
      return { message: `Todo ${id} deleted successfully` };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(err.message || 'Failed to delete todo');
    } finally {
      await queryRunner.release();
    }
  }

  // ----------------- SUBTASKS -----------------

  // CREATE SUBTASK
  async createSubtask(todoId: number, dto: CreateSubtaskDto) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      // ensure todo exists
      const todo = await queryRunner.query(`SELECT id FROM todos WHERE id = ?`, [todoId]);
      if (!todo || todo.length === 0) throw new NotFoundException('Parent todo not found');

      const { title } = dto;
      const result: any = await queryRunner.query(
        `INSERT INTO subtasks (todo_id, title) VALUES (?, ?)`,
        [todoId, title]
      );
      await queryRunner.commitTransaction();
      const subId = result.insertId;
      // return updated todo (preferred shape)
      return this.findOne(todoId);
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(err.message || 'Failed to create subtask');
    } finally {
      await queryRunner.release();
    }
  }

  // UPDATE SUBTASK
  async updateSubtask(todoId: number, subtaskId: number, dto: UpdateSubtaskDto) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      // verify subtask belongs to todo
      const found = await queryRunner.query(
        `SELECT id FROM subtasks WHERE id = ? AND todo_id = ?`,
        [subtaskId, todoId]
      );
      if (!found || found.length === 0) throw new NotFoundException('Subtask not found');

      const sets: string[] = [];
      const params: any[] = [];
      if (dto.title !== undefined) {
        sets.push('title = ?');
        params.push(dto.title);
      }
      if (dto.completed !== undefined) {
        sets.push('completed = ?');
        params.push(dto.completed ? 1 : 0);
      }
      if (sets.length > 0) {
        params.push(subtaskId);
        await queryRunner.query(`UPDATE subtasks SET ${sets.join(', ')} WHERE id = ?`, params);
      }

      await queryRunner.commitTransaction();
      return this.findOne(todoId);
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(err.message || 'Failed to update subtask');
    } finally {
      await queryRunner.release();
    }
  }

  // TOGGLE SUBTASK
  async toggleSubtask(todoId: number, subtaskId: number, completed: boolean) {
    return this.updateSubtask(todoId, subtaskId, { completed });
  }

  // DELETE SUBTASK
  async deleteSubtask(todoId: number, subtaskId: number) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const found = await queryRunner.query(
        `SELECT id FROM subtasks WHERE id = ? AND todo_id = ?`,
        [subtaskId, todoId]
      );
      if (!found || found.length === 0) throw new NotFoundException('Subtask not found');

      await queryRunner.query(`DELETE FROM subtasks WHERE id = ?`, [subtaskId]);
      await queryRunner.commitTransaction();
      return this.findOne(todoId);
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(err.message || 'Failed to delete subtask');
    } finally {
      await queryRunner.release();
    }
  }
}
