import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { Todo ,Subtask} from './todos/entities/todo.entity';
import { TodosModule } from './todos/todos.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: 'localhost',      
      port: 3306,              // default MySQL port
      username: 'root',       
      password: 'Admin@123',  
      database: 'demo',     
      entities: [Todo,Subtask],        // DB entities
      synchronize: true,       
    }),
    TodosModule,
    
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
