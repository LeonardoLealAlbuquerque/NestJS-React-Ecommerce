// test/utils/user-mocks.ts
import { CreateUserDto, UserRole } from 'src/user/dto/createUser.dto';
import { UpdateUserDto } from 'src/user/dto/updateUser.dto';
import { User } from 'src/user/entities/user.entity';

export const makeCreateUserDto = (overrides: Partial<CreateUserDto> = {}) => ({
  name: 'John Doe',
  email: 'john@example.com',
  password: 'password123',
  role: UserRole.ADMIN,
  isActive: true,
  createdAt: new Date().toISOString(),
  ...overrides,
});

export const makeUpdateUserDto = (overrides: Partial<UpdateUserDto> = {}) => ({
  ...makeCreateUserDto(),
  updatedAt: new Date().toISOString(),
  updatedBy: 'uuid-updated',
  profileId: 'uuid-profile',
  ...overrides,
});

export const makeCreateUserDtoAuth = () => ({
  ...makeCreateUserDto({
    role: UserRole.ADMIN,
    name: 'Admin User',
    email: 'userAdmin@example.com',
  }),
});

export const makeUser = (overrides: Partial<User> = {}): User => ({
  id: overrides.id || 'uuid-123',
  name: 'John Doe',
  email: 'john@example.com',
  avatarKey: null,
  password: 'hashedPassword123',
  role: UserRole.CUSTOMER,
  isActive: true,
  createdAt: new Date(),
  createdBy: 'uuid-creator',
  profile: null,
  ...overrides,
});
