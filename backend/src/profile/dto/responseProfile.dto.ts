import { EmergencyContact } from "../entities/emergencyContact";
import { AddressDto } from "./address.dto";

export class ResponseProfileDto {
  id: string;
  name: string;
  cpf: string;
  birthDate: Date;
  phone: string;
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