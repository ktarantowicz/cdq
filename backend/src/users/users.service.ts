import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from '../schemas/user.schema';
import { CreateUserDto } from './dto/create-user.dto';
import { PreferencesDto } from './dto/preferences.dto';

export interface UserListItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  organizationId: string;
}

const VALID_COLUMNS = new Set(['firstName', 'lastName', 'email', 'role']);
const VALID_SORT = new Set(['firstName', 'lastName', 'email']);

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

  async listByOrg(organizationId: string): Promise<UserListItem[]> {
    const users = await this.userModel
      .find({ organizationId: new Types.ObjectId(organizationId) })
      .lean();
    return users.map(this.toListItem);
  }

  async create(dto: CreateUserDto, organizationId: string): Promise<UserListItem> {
    const passwordHash = await bcrypt.hash(dto.password, 10);
    try {
      const user = await this.userModel.create({
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        passwordHash,
        role: dto.role ?? 'member',
        organizationId: new Types.ObjectId(organizationId),
      });
      return this.toListItem(user);
    } catch (err: any) {
      if (err?.code === 11000) {
        throw new HttpException(
          { errors: [{ field: 'email', message: 'Already in use' }] },
          HttpStatus.CONFLICT,
        );
      }
      throw err;
    }
  }

  async getPreferences(userId: string, requestorId: string) {
    if (userId !== requestorId) throw new ForbiddenException();
    const user = await this.userModel.findById(userId).lean();
    if (!user) throw new NotFoundException();
    return user.preferences;
  }

  async savePreferences(userId: string, requestorId: string, dto: PreferencesDto) {
    if (userId !== requestorId) throw new ForbiddenException();

    if (!VALID_SORT.has(dto.tablePreferences.defaultSort)) {
      throw new UnprocessableEntityException({
        errors: [{ field: 'tablePreferences.defaultSort', message: 'Invalid sort field' }],
      });
    }

    const visibleColumns = dto.tablePreferences.visibleColumns.filter((c) =>
      VALID_COLUMNS.has(c),
    );

    const preferences = {
      theme: dto.theme,
      tablePreferences: { visibleColumns, defaultSort: dto.tablePreferences.defaultSort },
      savedAt: new Date(),
    };

    const result = await this.userModel.updateOne({ _id: userId }, { $set: { preferences } });
    if (result.matchedCount === 0) throw new NotFoundException();
    return preferences;
  }

  private toListItem(user: User & { _id: Types.ObjectId; organizationId: Types.ObjectId }): UserListItem {
    return {
      id: user._id.toString(),
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId.toString(),
    };
  }
}
