import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseFilePipeBuilder,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/createUser.dto';
import { UpdateUserDto } from './dto/updateUser.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { AddHeaderInterceptor } from 'src/common/interceptors/add-header.interceptor';
import { AuthTokenGuard } from 'src/auth/guards/auth-token.guard';
import { TokenPayloadDto } from 'src/auth/dto/token-payload.dto';
import { TokenPayloadParam } from 'src/auth/params/token-payload.param';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { UserRole } from './entities/user.entity';

@Controller('user')
@UseInterceptors(AddHeaderInterceptor)
export class UserController {
  constructor(private readonly userService: UserService) {}
  @Post()
  async create(
    @Body() body: CreateUserDto,
    @TokenPayloadParam() TokenPayload?: TokenPayloadDto,
  ) {
    return this.userService.create(body, TokenPayload);
  }

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @Patch(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateUserDto,
    @TokenPayloadParam() TokenPayload: TokenPayloadDto,
  ) {
    return this.userService.update(id, body, TokenPayload);
  }

  @UseGuards(AuthTokenGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @Get()
  async findAll(@Query() paginationDto: PaginationDto) {
    return this.userService.findAll(paginationDto);
  }

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @Get('me')
  findCurrentUser(@TokenPayloadParam() token: TokenPayloadDto) {
    return this.userService.findCurrentUser(token.sub);
  }

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @UseInterceptors(FileInterceptor('avatar'))
  @Patch('me/avatar')
  updateAvatar(
    @TokenPayloadParam() token: TokenPayloadDto,
    @UploadedFile(
      new ParseFilePipeBuilder()
        .addFileTypeValidator({
          fileType: /^image\/(jpeg|png|webp)$/,
        })
        .addMaxSizeValidator({ maxSize: 5 * 1024 * 1024 })
        .build({ errorHttpStatusCode: 422 }),
    )
    file: Express.Multer.File,
  ) {
    return this.userService.updateAvatar(token.sub, file);
  }

  @UseGuards(AuthTokenGuard, RolesGuard)
  @ApiBearerAuth()
  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @TokenPayloadParam() token?: TokenPayloadDto,
  ) {
    return token
      ? this.userService.findOne(id, token)
      : this.userService.findOne(id);
  }

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @Delete(':id')
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @TokenPayloadParam() TokenPayload: TokenPayloadDto,
  ) {
    await this.userService.remove(id, TokenPayload);
    return { message: `Usuário com ID ${id} apagado.` };
  }
}
