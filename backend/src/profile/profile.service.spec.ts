import { Test, TestingModule } from '@nestjs/testing';
import { ProfileService } from './profile.service';
import { Profile } from './entities/profile.entity';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { makeCreateProfileDto, makeProfile, makeUpdateProfileDto } from '../../test/utils/profile-mock';
import { NotFoundException } from '@nestjs/common/exceptions';

describe('ProfileService', () => {
  let service: ProfileService;
  let repository: Repository<Profile>;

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
            findOneBy: jest.fn(),
            preload: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
            delete: jest.fn()
          },
        },
      ],
    }).compile();

    service = module.get<ProfileService>(ProfileService);
    repository = module.get<Repository<Profile>>(getRepositoryToken(Profile));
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
