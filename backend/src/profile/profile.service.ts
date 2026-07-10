import { Injectable, NotFoundException, Scope } from '@nestjs/common';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { Profile } from './entities/profile.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { ResponseProfileDto } from './dto/responseProfile.dto';

@Injectable({ scope: Scope.DEFAULT })
export class ProfileService {
  constructor(
    @InjectRepository(Profile)
    private profilesRepository: Repository<Profile>,
  ) { }

  throwNotFoundError() {
    throw new NotFoundException('Profile não encontrado');
  }

  async create(
    createProfileDto: CreateProfileDto,
  ): Promise<ResponseProfileDto> {
    const newProfile = {
      ...createProfileDto,
      user: { id: createProfileDto.userId },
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

  async findOne(id: string): Promise<ResponseProfileDto> {
    const profile = await this.profilesRepository.findOneBy({ id });
    if (!profile) throw new NotFoundException('Profile não encontrado');

    return profile;
  }

  async findOneByUser(id: string): Promise<ResponseProfileDto> {
    const profile = await this.profilesRepository.findOneBy({
      user: {
        id: id
      }
    });

    if (!profile) throw new NotFoundException('Profile não encontrado');

    return profile;
  }

  async update(
    id: string,
    updateProfileDto: UpdateProfileDto,
  ): Promise<ResponseProfileDto> {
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
    const profile = await this.profilesRepository.findOne({
      where: { user: { id } },
    });

    if (!profile) this.throwNotFoundError();
    const updatedProfile = this.profilesRepository.merge(profile, {
      ...updateProfileDto,
      updatedBy: id,
    });

    return this.profilesRepository.save(updatedProfile);
  }

  async remove(id: string): Promise<ResponseProfileDto> {
    const profile = await this.findOne(id);
    if (!profile) this.throwNotFoundError();
    await this.profilesRepository.delete(profile.id);
    return profile;
  }

}
