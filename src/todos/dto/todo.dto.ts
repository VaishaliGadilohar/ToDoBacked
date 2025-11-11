import { Type } from 'class-transformer';
import { IsString, IsOptional,IsNotEmpty, IsBoolean } from 'class-validator';

export class CreateTodoDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateTodoDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean) // helps when body sends "true"/"false" as strings
  completed?: boolean;
}



export class CreateSubtaskDto {
  @IsString()
  @IsNotEmpty()
  title: string;
}


export class UpdateSubtaskDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  completed?: boolean;
}
