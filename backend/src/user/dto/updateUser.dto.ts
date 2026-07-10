import { PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './createUser.dto';
import { IsDateString, IsOptional, IsUUID } from 'class-validator';

export class UpdateUserDto extends PartialType(CreateUserDto) {
  @IsOptional()
  @IsUUID()
  readonly updatedBy?: string;

  @IsOptional()
  @IsDateString()
  readonly updatedAt?: string;
  @IsOptional()
  @IsUUID()
  readonly profileId?: string;
}
