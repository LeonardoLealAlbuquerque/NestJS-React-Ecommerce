import * as fs from 'fs/promises';
import * as path from 'path';
import { CreateUserDto, UserRole } from './dto/createUser.dto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Scope,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { UpdateUserDto } from './dto/updateUser.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { HashingServiceProtocol } from 'src/auth/hashing/hashing.service';
import { TokenPayloadDto } from 'src/auth/dto/token-payload.dto';
import { ResponseUserDto } from './dto/responseUser..dto';
import { CurrentUserDto } from './dto/current-user.dto';

@Injectable({ scope: Scope.DEFAULT })
export class UserService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private readonly hashingService: HashingServiceProtocol,
  ) {}

  throwNotFoundError() {
    throw new NotFoundException('Usuario não encontrado');
  }

  async create(
    createUserDto: CreateUserDto,
    tokenPayload?: TokenPayloadDto,
  ): Promise<ResponseUserDto> {
    try {
      const passwordHash = await this.hashingService.hash(
        createUserDto.password,
      );

      const newUser = {
        ...createUserDto,
        role: UserRole.CUSTOMER,
        isActive: true,
        createdBy: tokenPayload ? tokenPayload.sub : null,
        password: passwordHash,
      };

      const user = this.usersRepository.create(newUser);
      await this.usersRepository.save(user);
      return user;
    } catch (e) {
      if (e.code === '23505') {
        throw new ConflictException('E-mail já está cadastrado.');
      }

      throw e;
    }
  }

  async update(
    id: string,
    updateUserDto: UpdateUserDto,
    tokenPayload: TokenPayloadDto,
  ): Promise<ResponseUserDto> {
    const existingUser = await this.usersRepository.preload({
      id,
      ...updateUserDto,
    });
    if (!existingUser) throw this.throwNotFoundError();

    const isAdmin = tokenPayload.role === UserRole.ADMIN;
    if (existingUser.id !== tokenPayload.sub && !isAdmin) {
      throw new ForbiddenException('Você não pode alterar este usuário.');
    }

    type MutableUpdateUserDto = {
      -readonly [Key in keyof UpdateUserDto]: UpdateUserDto[Key];
    };
    const allowedChanges: MutableUpdateUserDto = { ...updateUserDto };
    if (existingUser.id === tokenPayload.sub) {
      delete allowedChanges.role;
      delete allowedChanges.isActive;
      delete allowedChanges.profileId;
      delete allowedChanges.updatedBy;
      delete allowedChanges.updatedAt;
      delete allowedChanges.createdBy;
      delete allowedChanges.createdAt;
    }

    let passwordHash: string | undefined;
    if (allowedChanges.password) {
      passwordHash = await this.hashingService.hash(
        allowedChanges.password,
      );
    }

    const { password: _password, ...safeChanges } = allowedChanges;
    if (passwordHash) {
      existingUser.password = passwordHash;
    }
    Object.assign(existingUser, safeChanges);
    return this.usersRepository.save(existingUser);
  }

  async findAll(paginationDto?: PaginationDto): Promise<ResponseUserDto[]> {
    const { limit = 10, offset = 0 } = paginationDto;
    const users = await this.usersRepository.find({
      take: limit,
      skip: offset,
      relations: ['profile'],
      order: {
        id: 'desc',
      },
      select: {
        profile: true,
      },
    });
    return users;
  }

  async findOne(
    id: string,
    tokenPayload?: TokenPayloadDto,
  ): Promise<ResponseUserDto> {
    const user = await this.usersRepository.findOneBy({ id });
    if (!user) throw new NotFoundException('Usuario não encontrado');
    if (
      tokenPayload &&
      tokenPayload.role !== UserRole.ADMIN &&
      user.id !== tokenPayload.sub
    ) {
      throw new ForbiddenException('Você não pode consultar este usuário.');
    }

    return user;
  }

  async findCurrentUser(id: string): Promise<CurrentUserDto> {
    const user = await this.usersRepository.findOne({
      where: { id },
      select: { id: true, name: true, email: true, avatarKey: true },
    });
    if (!user) throw new NotFoundException('Usuário não encontrado');

    return user;
  }

  async updateAvatar(
    id: string,
    file: Express.Multer.File,
  ): Promise<CurrentUserDto> {
    const user = await this.findCurrentUser(id);
    const extensionsByMimeType: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    };
    const extension = extensionsByMimeType[file.mimetype];
    if (!extension) {
      throw new BadRequestException('Formato de imagem não suportado');
    }

    const picturesDirectory = path.resolve(process.cwd(), 'pictures');
    const avatarKey = `${id}-avatar-${Date.now()}-${Math.round(
      Math.random() * 1e9,
    )}.${extension}`;
    const avatarPath = path.join(picturesDirectory, avatarKey);

    await fs.mkdir(picturesDirectory, { recursive: true });
    await fs.writeFile(avatarPath, file.buffer);

    try {
      const updateResult = await this.usersRepository.update(id, { avatarKey });
      if (!updateResult.affected) {
        throw new NotFoundException('Usuário não encontrado');
      }
    } catch (error) {
      await this.deleteFileIfExists(avatarPath);
      throw error;
    }

    if (user.avatarKey && path.basename(user.avatarKey) === user.avatarKey) {
      await this.deleteFileIfExists(
        path.join(picturesDirectory, user.avatarKey),
      );
    }

    return this.findCurrentUser(id);
  }

  private async deleteFileIfExists(filePath: string): Promise<void> {
    try {
      await fs.unlink(filePath);
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        return;
      }
      throw error;
    }
  }

  async remove(
    id: string,
    tokenPayload: TokenPayloadDto,
  ): Promise<ResponseUserDto> {
    const user = await this.findOne(id);
    if (!user) this.throwNotFoundError();
    if (
      tokenPayload.role !== UserRole.ADMIN &&
      user.id !== tokenPayload.sub
    ) {
      throw new ForbiddenException('Você não é um usuario.');
    }
    await this.usersRepository.delete(user.id);
    return user;
  }
}
