import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from './user.service';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { HashingServiceProtocol } from 'src/auth/hashing/hashing.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserRole } from './dto/createUser.dto';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { makeCreateUserDto, makeUpdateUserDto, makeUser } from '../../test/utils/user-mock';

describe('UserService', () => {
  let service: UserService;
  let repository: Repository<User>;
  let hashingService: HashingServiceProtocol;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: getRepositoryToken(User),
          useValue: {
            save: jest.fn(),
            create: jest.fn(),
            findOne: jest.fn(),
            findOneBy: jest.fn(),
            preload: jest.fn(),
            update: jest.fn(),
            find: jest.fn(),
            remove: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: HashingServiceProtocol,
          useValue: {
            hash: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
    repository = module.get<Repository<User>>(getRepositoryToken(User));
    hashingService = module.get<HashingServiceProtocol>(HashingServiceProtocol);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should throw NotFoundException if user not found', () => {
    expect(() => service.throwNotFoundError()).toThrow(NotFoundException);
  });

  describe('create', () => {
    it('should create a new user', async () => {
      const createUserDto = makeCreateUserDto();

      const mockUser = makeUser();

      jest.spyOn(hashingService, 'hash').mockResolvedValue(mockUser.password);
      jest.spyOn(repository, 'create').mockReturnValue(mockUser);

      const result = await service.create(createUserDto);

      expect(hashingService.hash).toHaveBeenCalledWith(createUserDto.password);
      expect(repository.create).toHaveBeenCalledWith({
        name: createUserDto.name,
        email: createUserDto.email,
        role: UserRole.CUSTOMER,
        isActive: true,
        createdAt: createUserDto.createdAt,
        createdBy: null,
        password: mockUser.password,
      });
      expect(repository.save).toHaveBeenCalledWith(mockUser);
      expect(result).toEqual(mockUser);
    });

    it('should throw an error if email exists', async () => {
      jest.spyOn(repository, 'save').mockRejectedValue({ code: '23505' });

      await expect(service.create({} as undefined)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should rethrow other errors', async () => {
      const genericError = new Error('Generic error');
      jest.spyOn(repository, 'save').mockRejectedValue(genericError);
      await expect(service.create({} as undefined)).rejects.toThrow(
        genericError,
      );
    });
  });

  describe('findOne', () => {
    it('should return if a person is found', async () => {
      const userFounded = makeUser();

      jest.spyOn(repository, 'findOneBy').mockResolvedValue(userFounded);

      const result = await service.findOne(userFounded.id);

      expect(result).toEqual(userFounded);
    });

    describe('findCurrentUser', () => {
      it('returns only safe account and avatar fields for the authenticated user', async () => {
        const currentUser = Object.assign(new User(), {
          id: 'user-123',
          name: 'Test User',
          email: 'test@example.com',
          avatarKey: 'user-123-avatar.jpg',
        });
        jest.spyOn(repository, 'findOne').mockResolvedValue(currentUser);

        const result = await service.findCurrentUser(currentUser.id);

        expect(repository.findOne).toHaveBeenCalledWith({
          where: { id: currentUser.id },
          select: { id: true, name: true, email: true, avatarKey: true },
        });
        expect(result).toEqual(currentUser);
        expect(result).not.toHaveProperty('password');
      });

      it('throws when the authenticated user no longer exists', async () => {
        jest.spyOn(repository, 'findOne').mockResolvedValue(null);

        await expect(service.findCurrentUser('missing-user')).rejects.toThrow(
          NotFoundException,
        );
      });
    });

    it('should return a founded person', async () => {
      await expect(service.findOne('1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('should return a list of users', async () => {
      const paginationMock = { limit: 10, offset: 0 };
      const usersMock = [ makeUser() ];
      jest.spyOn(repository, 'find').mockResolvedValue(usersMock);
      const result = await service.findAll(paginationMock);
      expect(result).toEqual(usersMock);
    });
  });

  describe('update', () => {
    it('should update a user', async () => {

      const updatedUserDto = makeUpdateUserDto();

      const mockUser = makeUser();

      const tokenPayload = {
        sub: mockUser.id,
        email: mockUser.email,
        iat: 0,
        exp: 0,
        aud: '',
        iss: '',
      };

      jest.spyOn(hashingService, 'hash').mockResolvedValueOnce(mockUser.password);
      jest.spyOn(repository, 'preload').mockResolvedValue(mockUser);
      jest.spyOn(repository, 'save').mockResolvedValue(mockUser);
      const result = await service.update(mockUser.id, updatedUserDto, tokenPayload);
      expect(result).toEqual(mockUser);
      expect(hashingService.hash).toHaveBeenCalledWith(updatedUserDto.password);
      expect(repository.preload).toHaveBeenCalledWith({
        id: mockUser.id,
        ...updatedUserDto,
      });
      expect(repository.save).toHaveBeenCalledWith(mockUser);
    });

    it("should throw a ForbiddenException if user ids don't match", async () => {

      const mockUser = makeUser({
        name: '',
        email: '',
        password: '',
        role: UserRole.CUSTOMER,
        isActive: true,
        createdAt: new Date(),
        createdBy: null,
        profile: null,
      });

      const tokenPayload = {
        sub: 'different-uuid',
        email: '',
        iat: 0,
        exp: 0,
        aud: '',
        iss: '',
      };

      const updatedUserDto = makeUpdateUserDto();

      jest.spyOn(repository, 'preload').mockResolvedValue(mockUser);
      await expect(
        service.update(mockUser.id, updatedUserDto, tokenPayload),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException if user not found', async () => {
      const userId = 'uuid-123';
      const tokenPayload = {
        sub: userId,
        email: '',
        iat: 0,
        exp: 0,
        aud: '',
        iss: '',
      };
      const updatedUserDto = makeUpdateUserDto();

      jest.spyOn(repository, 'preload').mockResolvedValue(null);
      await expect(
        service.update(userId, updatedUserDto, tokenPayload),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    const userMock = makeUser();
    const tokenPayload = {
      sub: userMock.id,
      email: '',
      iat: 0,
      exp: 0,
      aud: '',
      iss: '',
    };

    beforeEach(() => {
      jest.spyOn(service, 'findOne').mockResolvedValue(userMock);
      jest.spyOn(repository, 'remove').mockResolvedValue(userMock);
    });

    it('should remove a user', async () => {
      const result = await service.remove(userMock.id, tokenPayload);
      expect(service.findOne).toHaveBeenCalledWith(userMock.id);
      expect(repository.delete).toHaveBeenCalledWith(userMock.id);
      expect(result).toEqual(userMock);
    });

    it('should throw NotFoundException if user not found', async () => {
      jest.spyOn(service, 'findOne').mockResolvedValue(null);
      await expect(service.remove(userMock.id, tokenPayload)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw Forbidden exception if user not found', async () => {
      const tokenPayloadModified = {...tokenPayload, sub: 'dasdsadasd'}
      jest.spyOn(service, 'findOne').mockResolvedValue(userMock);
      await expect(service.remove(userMock.id, tokenPayloadModified)).rejects.toThrow(
        ForbiddenException
      );
    });

  });
});
