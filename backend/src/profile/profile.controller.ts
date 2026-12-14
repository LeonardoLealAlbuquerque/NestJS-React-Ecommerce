import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import { ProfileService } from './profile.service';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { AuthTokenGuard } from 'src/auth/guards/auth-token.guard';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { ApiBearerAuth } from '@nestjs/swagger';
import { TokenPayloadParam } from 'src/auth/params/token-payload.param';
import { TokenPayloadDto } from 'src/auth/dto/token-payload.dto';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { UserRole } from 'src/user/entities/user.entity';

@ApiBearerAuth()
@UseGuards(AuthTokenGuard)
@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) { }

  @Post()
  create(
    @Body() createProfileDto: CreateProfileDto,
    @TokenPayloadParam() token?: TokenPayloadDto,
  ) {
    return this.profileService.create(createProfileDto, token);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get()
  findAll(@Query() paginationDto: PaginationDto) {
    return this.profileService.findAll(paginationDto);
  }

  @Get('user')
  findOneByToken(@TokenPayloadParam() token: TokenPayloadDto) {
    return this.profileService.findOneByUser(token.sub);
  }

  @Patch('user')
  updateByToken(
    @TokenPayloadParam() token: TokenPayloadDto,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    return this.profileService.updateByUser(token.sub, updateProfileDto);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @TokenPayloadParam() token?: TokenPayloadDto,
  ) {
    return token
      ? this.profileService.findOne(id, token)
      : this.profileService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateProfileDto: UpdateProfileDto,
    @TokenPayloadParam() token?: TokenPayloadDto,
  ) {
    return this.profileService.update(id, updateProfileDto, token);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @TokenPayloadParam() token?: TokenPayloadDto,
  ) {
    return this.profileService.remove(id, token);
  }
}
