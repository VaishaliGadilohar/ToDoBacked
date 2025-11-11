

import { Entity, PrimaryGeneratedColumn, Column, OneToMany,ManyToOne } from 'typeorm';

@Entity()
export class Todo {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ default: false })
  completed: boolean;

  @OneToMany(() => Subtask, (s) => s.todo, { cascade: true })
  subtasks: Subtask[];
}



@Entity()
export class Subtask {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ default: false })
  completed: boolean;

  @ManyToOne(() => Todo, (t) => t.subtasks, { onDelete: 'CASCADE' })
  todo: Todo;

  @Column()
  todoId: string;
}
