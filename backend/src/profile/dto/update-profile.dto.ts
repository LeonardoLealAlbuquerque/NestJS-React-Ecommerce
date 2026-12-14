import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { AddressDto } from './address.dto';
import { EmergencyContactDto } from './emergency-contact.dto';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  readonly name?: string;

  @IsOptional()
  @Matches(/^\d{11}$/)
  readonly cpf?: string | null;

  @IsOptional()
  @IsDateString()
  readonly birthDate?: string | null;

  @IsOptional()
  @IsString()
  readonly phone?: string | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => EmergencyContactDto)
  readonly emergencyContact?: EmergencyContactDto | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => AddressDto)
  readonly address?: AddressDto | null;
}
