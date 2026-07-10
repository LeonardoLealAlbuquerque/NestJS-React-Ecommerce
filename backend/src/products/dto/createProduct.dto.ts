import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(255)
  readonly name: string;

  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  readonly price: number;

  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  @MaxLength(255)
  readonly description: string;

  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  readonly quantity: number;

  @IsString()
  @IsNotEmpty()
  readonly brand: string;
  
  @Type(() => Boolean)
  @IsOptional()
  @IsBoolean()
  readonly isActive?: boolean;
}
