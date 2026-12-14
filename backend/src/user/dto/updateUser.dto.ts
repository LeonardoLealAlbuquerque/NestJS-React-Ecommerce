import { PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './createUser.dto';
import { IsBoolean, IsEnum, IsDateString, IsOptional, IsUUID } from 'class-validator';
import { UserRole } from './createUser.dto';

export class UpdateUserDto extends PartialType(CreateUserDto) {
  @IsOptional()
  @IsEnum(UserRole)
  readonly role?: UserRole;

  @IsOptional()
  @IsBoolean()
  readonly isActive?: boolean;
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
