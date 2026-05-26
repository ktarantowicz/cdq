import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { JwtPayload } from '../auth/jwt.strategy';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { PreferencesDto } from './dto/preferences.dto';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get()
  list(@CurrentUser() user: JwtPayload) {
    return this.usersService.listByOrg(user.organizationId);
  }

  @Post()
  create(@Body() dto: CreateUserDto, @CurrentUser() user: JwtPayload) {
    if (user.role !== 'admin') throw new ForbiddenException();
    return this.usersService.create(dto, user.organizationId);
  }

  @Get(':userId/preferences')
  getPreferences(@Param('userId') userId: string, @CurrentUser() user: JwtPayload) {
    return this.usersService.getPreferences(userId, user.sub);
  }

  @Put(':userId/preferences')
  savePreferences(
    @Param('userId') userId: string,
    @Body() dto: PreferencesDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.usersService.savePreferences(userId, user.sub, dto);
  }
}
