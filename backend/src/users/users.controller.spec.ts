import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  let controller: UsersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: {
            listByOrg: jest.fn().mockResolvedValue([]),
            create: jest.fn(),
            getPreferences: jest.fn(),
            savePreferences: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  describe('POST /users', () => {
    it('throws ForbiddenException when caller has role member', () => {
      const memberPayload = { sub: 'user-id', organizationId: 'org-id', role: 'member' };
      const dto = { firstName: 'John', lastName: 'Smith', email: 'john@example.com', password: 'password123' };

      expect(() => controller.create(dto as any, memberPayload)).toThrow(ForbiddenException);
    });
  });
});
