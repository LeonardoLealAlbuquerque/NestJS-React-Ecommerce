// test/utils/user-mocks.ts
import { CreateProfileDto } from 'src/profile/dto/create-profile.dto';
import { UpdateProfileDto } from 'src/profile/dto/update-profile.dto';
import { Address } from 'src/profile/entities/address.entity';
import { Profile } from 'src/profile/entities/profile.entity';

export const makeCreateProfileDto = (
  overrides: Partial<CreateProfileDto> = {},
): CreateProfileDto => ({
  name: 'John Doe',
  cpf: '12345678901',
  birthDate: new Date('1990-01-01').toISOString(),
  phone: '11999999999',
  createdAt: new Date().toISOString(),
  createdBy: 'uuid-creator',
  address: makeAddress(),
  userId: 'uuid-user',
  emergencyContact: {
    name: 'Jane Doe',
    telephone: '11888888888',
    kinship: 'Sister',
  },
  ...overrides,
});

export const makeUpdateProfileDto = (
  overrides: Partial<UpdateProfileDto> = {},
): UpdateProfileDto => ({
  name: 'John Doe',
  cpf: '12345678901',
  birthDate: new Date('1990-01-01').toISOString(),
  phone: '11999999999',
  address: makeAddress(),
  emergencyContact: {
    name: 'Jane Doe',
    phone: '11888888888',
    relationship: 'Sister',
  },
  ...overrides,
});

export const makeAddress = (overrides: Partial<Address> = {}): Address => ({
  cep: '01234567',
  street: '123 Main St',
  number: '123',
  district: 'Bela Vista',
  city: 'São Paulo',
  state: 'SP',
  ...overrides,
});

export const makeProfile = (overrides: Partial<Profile> = {}): Profile => ({
  id: overrides.id || 'uuid-profile',
  name: 'John Doe',
  createdAt: new Date(),
  createdBy: 'uuid-creator',
  phone: '11999999999',
  emergencyContact:{
    name: 'Jane Doe',
    phone: '11888888888',
    relationship: 'Sister',
  },
  address: makeAddress(),
  cpf: '12345678901',
  birthDate: new Date('1990-01-01'),
  updatedBy: 'uuid-updated',
  updatedAt: new Date(),
  user: {id: 'uuid-user', ...overrides.user},
  ...overrides,
});