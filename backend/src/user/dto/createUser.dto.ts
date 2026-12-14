import {
  IsString,
  IsOptional,
  IsDateString,
  IsUUID,
  IsEnum,
  IsBoolean,
  IsEmail,
  MinLength,
  IsNotEmpty,
} from 'class-validator';

export enum UserRole {
  CUSTOMER = 'customer',
  ADMIN = 'admin',
  SELLER = 'seller',
}

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  readonly name: string;

  @IsEmail()
  readonly email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  readonly password: string;

  @IsOptional()
  @IsEnum(UserRole)
  readonly role?: UserRole;

  @IsBoolean()
  @IsOptional()
  readonly isActive?: boolean;

  @IsDateString()
  @IsOptional()
  readonly createdAt: string;

  @IsOptional()
  @IsUUID()
  readonly createdBy?: string;

  @IsOptional()
  @IsUUID()
  readonly profileId?: string;
}
