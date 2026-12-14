import { Transform, Type } from 'class-transformer';
import {
  IsDefined,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

class CheckoutAddressDto {
  @Transform(({ value }) =>
    value === null || value === undefined
      ? value
      : String(value).replace(/\D/g, ''),
  )
  @IsString()
  @Matches(/^\d{8}$/)
  cep: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  street: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  number: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  district: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  city: string;

  @Transform(({ value }) =>
    value === null || value === undefined
      ? value
      : String(value).trim().toUpperCase(),
  )
  @IsString()
  @Matches(/^[A-Z]{2}$/)
  state: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{8}$/)
  zipCode?: string;
}

export class CreateOrderDto {
  @IsDefined()
  @ValidateNested()
  @Type(() => CheckoutAddressDto)
  shippingAddress: CheckoutAddressDto;
}
