import {
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { Organization, OrganizationDocument } from '../schemas/organization.schema';
import { User, UserDocument } from '../schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { TOKEN_TTL } from '../common/constants';

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  organizationId: string;
  organizationName: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(Organization.name) private orgModel: Model<OrganizationDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<UserProfile> {
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const org = await this.orgModel.create({ name: dto.organizationName });
    try {
      const user = await this.userModel.create({
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        passwordHash,
        role: 'admin',
        organizationId: org._id,
      });
      return this.toProfile(user, org.name);
    } catch (err: any) {
      await this.orgModel.deleteOne({ _id: org._id }).catch(() => null);
      if (err?.code === 11000) {
        throw new HttpException(
          { errors: [{ field: 'email', message: 'Already in use' }] },
          HttpStatus.CONFLICT,
        );
      }
      throw err;
    }
  }

  async login(dto: LoginDto): Promise<UserProfile> {
    const user = await this.userModel.findOne({ email: dto.email }).lean();
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const match = await bcrypt.compare(dto.password, user.passwordHash);
    if (!match) throw new UnauthorizedException('Invalid credentials');

    const org = await this.orgModel.findById(user.organizationId).lean();
    return this.toProfile(user, org?.name ?? '');
  }

  async getMe(userId: string): Promise<UserProfile> {
    const user = await this.userModel.findById(userId).lean();
    if (!user) throw new UnauthorizedException('User not found');
    const org = await this.orgModel.findById(user.organizationId).lean();
    return this.toProfile(user, org?.name ?? '');
  }

  signToken(profile: UserProfile): string {
    return this.jwtService.sign(
      { sub: profile.id, organizationId: profile.organizationId, role: profile.role },
      { expiresIn: TOKEN_TTL },
    );
  }

  private toProfile(user: User & { _id: Types.ObjectId }, orgName: string): UserProfile {
    return {
      id: user._id.toString(),
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId.toString(),
      organizationName: orgName,
    };
  }
}
