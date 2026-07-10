import {
  IsString,
  IsOptional,
  IsDateString,
  ValidateNested,
  IsUUID,
  IsNotEmpty,
  Matches,
} from 'class-validator';
import { Type } from 'class-transformer';
import { AddressDto } from './address.dto';

class EmergencyContactDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  telephone: string;

  @IsString()
  @IsNotEmpty()
  kinship: string;
}

export class CreateProfileDto {
  @IsString()
  @IsNotEmpty()
  readonly name: string;

  @IsDateString()
  readonly createdAt: string;

  @IsUUID()
  @IsNotEmpty()
  readonly createdBy: string;

  @IsString()
  @IsNotEmpty()
  readonly phone: string;

  @IsUUID()
  readonly userId: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => EmergencyContactDto)
  readonly emergencyContact?: EmergencyContactDto;

  @ValidateNested()
  @Type(() => AddressDto)
  readonly address?: AddressDto;

  @IsString()
  @Matches(/^\d{11}$/)
  readonly cpf: string;

  @IsDateString()
  readonly birthDate: string;
}
