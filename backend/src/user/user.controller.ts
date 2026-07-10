import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/createUser.dto';
import { UpdateUserDto } from './dto/updateUser.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { AddHeaderInterceptor } from 'src/common/interceptors/add-header.interceptor';
import { AuthTokenGuard } from 'src/auth/guards/auth-token.guard';
import { TokenPayloadDto } from 'src/auth/dto/token-payload.dto';
import { TokenPayloadParam } from 'src/auth/params/token-payload.param';
import { ApiBearerAuth } from '@nestjs/swagger';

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

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @Get()
  async findAll(@Query() paginationDto: PaginationDto) {
    return this.userService.findAll(paginationDto);
  }

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.findOne(id);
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
