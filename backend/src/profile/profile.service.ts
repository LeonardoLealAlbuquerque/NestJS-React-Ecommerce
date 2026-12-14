import { ForbiddenException, Injectable, NotFoundException, Scope } from '@nestjs/common';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { Profile } from './entities/profile.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { ResponseProfileDto } from './dto/responseProfile.dto';
import { User } from 'src/user/entities/user.entity';
import { UserRole } from 'src/user/entities/user.entity';
import { TokenPayloadDto } from 'src/auth/dto/token-payload.dto';

function isUniqueConstraintViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;

  if ('code' in error && error.code === '23505') return true;
  return (
    'driverError' in error &&
    error.driverError !== null &&
    typeof error.driverError === 'object' &&
    'code' in error.driverError &&
    error.driverError.code === '23505'
  );
}

@Injectable({ scope: Scope.DEFAULT })
export class ProfileService {
  constructor(
    @InjectRepository(Profile)
    private profilesRepository: Repository<Profile>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private dataSource: DataSource,
  ) { }

  throwNotFoundError() {
    throw new NotFoundException('Profile não encontrado');
  }

  async create(
    createProfileDto: CreateProfileDto,
    tokenPayload?: TokenPayloadDto,
  ): Promise<ResponseProfileDto> {
    if (
      tokenPayload &&
      tokenPayload.role !== UserRole.ADMIN &&
      createProfileDto.userId !== tokenPayload.sub
    ) {
      throw new ForbiddenException('Você não pode criar este perfil.');
    }
    const newProfile = {
      ...createProfileDto,
      user: { id: createProfileDto.userId },
      emergencyContact: createProfileDto.emergencyContact
        ? {
            name: createProfileDto.emergencyContact.name,
            phone: createProfileDto.emergencyContact.telephone,
            relationship: createProfileDto.emergencyContact.kinship,
          }
        : undefined,
    };
    const profile = this.profilesRepository.create(newProfile);
    return this.profilesRepository.save(profile);
  }

  async findAll(paginationDto: PaginationDto): Promise<ResponseProfileDto[]> {
    const { limit = 10, offset = 0 } = paginationDto;
    const profiles = await this.profilesRepository.find({
      take: limit,
      skip: offset,
      order: {
        id: 'desc',
      },
      select: {
        user: {
          id: true,
          name: true,
        },
      },
    });
    return profiles;
  }

  async findOne(
    id: string,
    tokenPayload?: TokenPayloadDto,
  ): Promise<ResponseProfileDto> {
    const profile = await this.profilesRepository.findOneBy({ id });
    if (!profile) throw new NotFoundException('Profile não encontrado');
    if (
      tokenPayload &&
      tokenPayload.role !== UserRole.ADMIN &&
      profile.user?.id !== tokenPayload.sub
    ) {
      throw new ForbiddenException('Você não pode consultar este perfil.');
    }

    return profile;
  }

  async findOneByUser(id: string): Promise<Profile> {
    const existingProfile = await this.profilesRepository.findOne({
      where: { user: { id } },
    });
    if (existingProfile) return existingProfile;

    const user = await this.usersRepository.findOne({
      where: { id },
      select: { id: true, name: true },
    });
    if (!user) throw new NotFoundException('Usuário não encontrado');

    const profile = this.profilesRepository.create({
      user: { id: user.id },
      name: user.name,
      cpf: null,
      birthDate: null,
      phone: null,
      createdBy: user.id,
    });

    try {
      return await this.profilesRepository.save(profile);
    } catch (error) {
      if (!isUniqueConstraintViolation(error)) throw error;

      const profileCreatedConcurrently = await this.profilesRepository.findOne({
        where: { user: { id } },
      });
      if (profileCreatedConcurrently) return profileCreatedConcurrently;
      throw error;
    }
  }

  async update(
    id: string,
    updateProfileDto: UpdateProfileDto,
    tokenPayload?: TokenPayloadDto,
  ): Promise<ResponseProfileDto> {
    if (tokenPayload) {
      const profile = await this.profilesRepository.findOneBy({ id });
      if (!profile) this.throwNotFoundError();
      if (
        tokenPayload.role !== UserRole.ADMIN &&
        profile.user?.id !== tokenPayload.sub
      ) {
        throw new ForbiddenException('Você não pode alterar este perfil.');
      }
    }
    const profile = await this.profilesRepository.preload({
      id,
      ...updateProfileDto,
    });

    if (!profile) this.throwNotFoundError();
    return this.profilesRepository.save(profile);
  }

  async updateByUser(
    id: string,
    updateProfileDto: UpdateProfileDto,
  ): Promise<ResponseProfileDto> {
    const profile = await this.findOneByUser(id);
    return this.dataSource.transaction(async (manager) => {
      const currentProfile = await manager.findOne(Profile, {
        where: { id: profile.id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!currentProfile) throw new NotFoundException('Profile não encontrado');

      const updatedProfile = manager.merge(Profile, currentProfile, {
        ...updateProfileDto,
        updatedBy: id,
      });
      const savedProfile = await manager.save(Profile, updatedProfile);

      if (updateProfileDto.name !== undefined) {
        await manager.update(User, { id }, { name: updateProfileDto.name });
      }

      return savedProfile;
    });
  }

  async remove(
    id: string,
    tokenPayload?: TokenPayloadDto,
  ): Promise<ResponseProfileDto> {
    const profile = tokenPayload
      ? await this.findOne(id, tokenPayload)
      : await this.findOne(id);
    if (!profile) this.throwNotFoundError();
    await this.profilesRepository.delete(profile.id);
    return profile;
  }

}
