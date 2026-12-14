import { EmergencyContact } from "../entities/emergencyContact";
import { AddressDto } from "./address.dto";

export class ResponseProfileDto {
  id: string;
  name: string;
  cpf: string | null;
  birthDate: Date | null;
  phone: string | null;
  createdAt: Date;
  createdBy: string;
  updatedAt?: Date;
  updatedBy?: string;

  user: {
    id: string;
  };

  emergencyContact?: EmergencyContact;
  address?: AddressDto;
}