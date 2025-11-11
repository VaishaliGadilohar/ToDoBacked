import { Controller, Get, Put,Post, Body, Patch, Param, Delete ,ParseIntPipe} from '@nestjs/common';
import { TodosService } from './todos.service';
import { CreateTodoDto,UpdateTodoDto , CreateSubtaskDto,
  UpdateSubtaskDto,} from './dto/todo.dto';

@Controller('todos')
export class TodosController {
  constructor(private readonly todosService: TodosService) {}

  @Post()
  create(@Body() createTodoDto: CreateTodoDto) {
    return this.todosService.create(createTodoDto);
  }

  @Get()
  findAll() {
    return this.todosService.findAll();
  }


 @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.todosService.findOne(id);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTodoDto) {
    return this.todosService.update(id, dto);
  }
  @Put(':id/toggle')
  toggle(@Param('id', ParseIntPipe) id: number, @Body('completed') completed: boolean) {
    return this.todosService.toggleTodo(id, completed);
  }


  // @Patch(':id')
  // update(@Param('id') id: string, @Body() updateTodoDto: UpdateTodoDto) {
  //   return this.todosService.update(+id, updateTodoDto);
  // }


   @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.todosService.remove(id);
  }


  // Subtasks
  @Post(':id/subtasks')
  createSubtask(@Param('id', ParseIntPipe) id: number, @Body() dto: CreateSubtaskDto) {
    return this.todosService.createSubtask(id, dto);
  }

  @Put(':id/subtasks/:subtaskId')
  updateSubtask(
    @Param('id', ParseIntPipe) id: number,
    @Param('subtaskId', ParseIntPipe) subtaskId: number,
    @Body() dto: UpdateSubtaskDto,
  ) {
    return this.todosService.updateSubtask(id, subtaskId, dto);
  }

  @Put(':id/subtasks/:subtaskId/toggle')
  toggleSubtask(
    @Param('id', ParseIntPipe) id: number,
    @Param('subtaskId', ParseIntPipe) subtaskId: number,
    @Body('completed') completed: boolean,
  ) {
    return this.todosService.toggleSubtask(id, subtaskId, completed);
  }

  @Delete(':id/subtasks/:subtaskId')
  deleteSubtask(@Param('id', ParseIntPipe) id: number, @Param('subtaskId', ParseIntPipe) subtaskId: number) {
    return this.todosService.deleteSubtask(id, subtaskId);
  }

}
