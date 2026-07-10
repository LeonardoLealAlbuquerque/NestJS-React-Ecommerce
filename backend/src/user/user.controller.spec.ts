import { UserController } from './user.controller';
import { CreateUserDto, UserRole } from './dto/createUser.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { UpdateUserDto } from './dto/updateUser.dto';
import { UserService } from './user.service';
import {
  makeCreateUserDto,
  makeUpdateUserDto,
  makeUser,
} from '../../test/utils/user-mock';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthTokenGuard } from 'src/auth/guards/auth-token.guard';
import { User } from './entities/user.entity';

describe('UserController', () => {
  let controller: UserController;

  let userServiceMock: {
    create: jest.Mock;
    findAll: jest.Mock;
    update: jest.Mock;
    findOne: jest.Mock;
    remove: jest.Mock;
  };

  beforeEach(async () => {
    userServiceMock = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [
        {
          provide: UserService,
          useValue: userServiceMock,
        },
      ],
    })
      .overrideGuard(AuthTokenGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<UserController>(UserController);
  });

  describe('create', () => {
    it('should use UserService', async () => {
      const createUserDto = makeCreateUserDto();
      const expected = {
        id: 1,
        ...createUserDto,
      };

      jest.spyOn(userServiceMock, 'create').mockResolvedValue(expected);

      const result = await controller.create(createUserDto);

      expect(userServiceMock.create).toHaveBeenCalledWith(createUserDto);
      expect(result).toEqual(expected);
    });
  });

  describe('findAll', () => {
    it('should use the UserService', async () => {
      const paginationMock = { limit: 10, offset: 0 };
      const usersMock = [makeUser()];
      jest.spyOn(userServiceMock, 'findAll').mockResolvedValue(usersMock);
      const result = await controller.findAll(paginationMock);
      expect(userServiceMock.findAll).toHaveBeenCalled();
      expect(result).toEqual(usersMock);
    });
  });

  describe('findOne', () => {
    it('should return if a person is found', async () => {
      const argument = 'uuid-test';
      const userMock = makeUser();

      jest.spyOn(userServiceMock, 'findOne').mockResolvedValue(userMock);

      const result = await controller.findOne(argument);

      expect(userServiceMock.findOne).toHaveBeenCalledWith(argument);
      expect(result).toEqual(userMock);
    });
  });

  describe('update', () => {
    it('should use the right arguments', async () => {
      const id = 'uuid-test';
      const mockUser: UpdateUserDto = makeUpdateUserDto({
        name: 'Quincy Sharp',
      });

      const tokenPayload = {
        sub: id,
        email: mockUser.email,
        iat: 0,
        exp: 0,
        aud: '',
        iss: '',
      };

      jest.spyOn(userServiceMock, 'update').mockResolvedValue(mockUser);
      const result = await controller.update(id, mockUser, tokenPayload);

      expect(userServiceMock.update).toHaveBeenCalledWith(
        id,
        mockUser,
        tokenPayload,
      );

      expect(result).toEqual(mockUser);
    });
  });

  describe('remove', () => {
    it('should use the right arguments', async () => {
      const userMock = makeUser();

      const tokenPayload = {
        sub: userMock.id,
        email:'',
        iat: 0,
        exp: 0,
        aud: '',
        iss: '',
      };


      jest.spyOn(userServiceMock, 'remove').mockResolvedValue(userMock);

      const result = await controller.remove(tokenPayload.sub, tokenPayload);

      expect(userServiceMock.remove).toHaveBeenCalledWith(userMock, tokenPayload);

      expect(result).toEqual(userMock);
    });
  });
});
