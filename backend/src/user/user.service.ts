import { CreateUserDto, UserRole } from './dto/createUser.dto';
import {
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
        role: createUserDto.role ?? UserRole.CUSTOMER,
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
    if (updateUserDto.password) {
      const passwordHash = await this.hashingService.hash(
        updateUserDto.password,
      );

      updateUserDto['passwordHash'] = passwordHash;
    }

    const user = await this.usersRepository.preload({
      id,
      ...updateUserDto,
    });

    if (!user) throw this.throwNotFoundError();

    if (user.id !== tokenPayload.sub) {
      throw new ForbiddenException('Você não é um usuario.');
    }

    return this.usersRepository.save(user);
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

  async findOne(id: string): Promise<ResponseUserDto> {
    const user = await this.usersRepository.findOneBy({ id });
    if (!user) throw new NotFoundException('Usuario não encontrado');

    return user;
  }

  async remove(
    id: string,
    tokenPayload: TokenPayloadDto,
  ): Promise<ResponseUserDto> {
    const user = await this.findOne(id);
    if (!user) this.throwNotFoundError();
    if (user.id !== tokenPayload.sub) {
      throw new ForbiddenException('Você não é um usuario.');
    }
    await this.usersRepository.delete(user.id);
    return user;
  }
}
