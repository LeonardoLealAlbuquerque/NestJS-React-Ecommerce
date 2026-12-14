import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { ProfileService } from './profile.service';
import { Profile } from './entities/profile.entity';
import { DataSource, Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { makeCreateProfileDto, makeProfile, makeUpdateProfileDto } from '../../test/utils/profile-mock';
import { NotFoundException } from '@nestjs/common/exceptions';
import { User } from 'src/user/entities/user.entity';

describe('ProfileService', () => {
  let service: ProfileService;
  let repository: Repository<Profile>;
  let usersRepository: Repository<User>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProfileService,
        {
          provide: getRepositoryToken(Profile),
          useValue: {
            save: jest.fn(),
            create: jest.fn(),
            find: jest.fn(),
            findOne: jest.fn(),
            findOneBy: jest.fn(),
            preload: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
            delete: jest.fn()
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
            update: jest.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: { transaction: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<ProfileService>(ProfileService);
    repository = module.get<Repository<Profile>>(getRepositoryToken(Profile));
    usersRepository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new profile', async () => {
      const createProfileDto = makeCreateProfileDto();
      const mockProfile = makeProfile();

      jest.spyOn(repository, 'create').mockReturnValue(mockProfile);
      jest.spyOn(repository, 'save').mockResolvedValue(mockProfile);

      const result = await service.create(createProfileDto);

      expect(repository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            ...createProfileDto,
            emergencyContact: {
              name: createProfileDto.emergencyContact?.name,
              phone: createProfileDto.emergencyContact?.telephone,
              relationship: createProfileDto.emergencyContact?.kinship,
            },
            user: { id: createProfileDto.userId },
          }),
        );
      expect(repository.save).toHaveBeenCalledWith(mockProfile);
      expect(result).toEqual(mockProfile);
    });
  });

  describe('findAll', ()=>{
        
    it('should find all profiles', async()=>{
      const paginationMock = { limit: 10, offset: 0};
      const profilesMock: Profile[] = [makeProfile()];
      jest.spyOn(repository, 'find').mockResolvedValue(profilesMock);
      const result = await service.findAll(paginationMock);
      expect(result).toEqual(profilesMock);
    });
  })

  describe('findOne', ()=>{
    it('should find a profile', async()=>{
      const profileFounded = makeProfile();
      jest.spyOn(repository, 'findOneBy').mockResolvedValue(profileFounded);
      const result = await service.findOne(profileFounded.id);
      expect(result).toEqual(profileFounded);
    });

    it('should throw NotFoundException if user not found',async()=>{
        const profileId = 'uuid-123'
        jest.spyOn(repository, 'findOneBy').mockResolvedValue(null);
        await expect(service.findOne(profileId)).rejects.toThrow(NotFoundException)
    });
  })

  describe('findOneByUser', () => {
    it('creates an empty profile the first time a user opens the account page', async () => {
      const user = { id: 'user-123', name: 'Test User' };
      const profile = makeProfile({
        name: user.name,
        cpf: null,
        birthDate: null,
        phone: null,
      });
      jest.spyOn(repository, 'findOne').mockResolvedValue(null);
      jest
        .spyOn(usersRepository, 'findOne')
        .mockResolvedValue(Object.assign(new User(), user));
      jest.spyOn(repository, 'create').mockReturnValue(profile);
      jest.spyOn(repository, 'save').mockResolvedValue(profile);

      const result = await service.findOneByUser(user.id);

      expect(repository.create).toHaveBeenCalledWith({
        user: { id: user.id },
        name: user.name,
        cpf: null,
        birthDate: null,
        phone: null,
        createdBy: user.id,
      });
      expect(result).toBe(profile);
    });

    it('reuses an existing profile without querying the user', async () => {
      const profile = makeProfile();
      jest.spyOn(repository, 'findOne').mockResolvedValue(profile);

      const result = await service.findOneByUser('user-123');

      expect(result).toBe(profile);
      expect(usersRepository.findOne).not.toHaveBeenCalled();
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('rejects profile creation when the authenticated user does not exist', async () => {
      jest.spyOn(repository, 'findOne').mockResolvedValue(null);
      jest.spyOn(usersRepository, 'findOne').mockResolvedValue(null);

      await expect(service.findOneByUser('missing-user')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', ()=>{
    it('should update a profile', async()=>{
      const updatedProfileDto = makeUpdateProfileDto();
      const mockProfile = makeProfile();
      jest.spyOn(repository, 'preload').mockResolvedValue(mockProfile);
      jest.spyOn(repository, 'save').mockResolvedValue(mockProfile);
      const result = await service.update(mockProfile.id, updatedProfileDto);

      expect(result).toEqual(mockProfile);
      expect(repository.preload).toHaveBeenCalledWith({
        id: mockProfile.id,
        ...updatedProfileDto
      });
      expect(repository.save).toHaveBeenCalledWith(mockProfile)
    });

    it('should throw NotFoundException if user not found',async()=>{
        const profileId = 'uuid-123'
        const updateProfileDto = makeUpdateProfileDto();
        jest.spyOn(repository, 'preload').mockResolvedValue(null);
        await expect(service.update(profileId, updateProfileDto)).rejects.toThrow(NotFoundException)
    });
  })

  describe('remove', ()=>{
    const profileMock = makeProfile();

    beforeEach(()=>{
      jest.spyOn(service, 'findOne').mockResolvedValue(profileMock);
    });

    it('should remove a user', async()=>{
      const result = await service.remove(profileMock.id)

      expect(service.findOne).toHaveBeenCalledWith(profileMock.id);
      expect(repository.delete).toHaveBeenCalledWith(profileMock.id);
      expect(result).toEqual(profileMock);
    })

    it('should throw NotFoundException if user not found', async () => {
      jest.spyOn(service, 'findOne').mockResolvedValue(null);
      await expect(service.remove(profileMock.id)).rejects.toThrow(
        NotFoundException,
      );
    });
  })
});
