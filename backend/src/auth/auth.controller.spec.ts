import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;

  const mockProfile = {
    id: 'user-id',
    firstName: 'Jane',
    lastName: 'Doe',
    email: 'jane@example.com',
    role: 'admin',
    organizationId: 'org-id',
    organizationName: 'Acme',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            register: jest.fn().mockResolvedValue(mockProfile),
            signToken: jest.fn().mockReturnValue('signed-token'),
          },
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  describe('POST /auth/register', () => {
    it('returns the user profile and sets the auth cookie', async () => {
      const dto = {
        firstName: 'Jane',
        lastName: 'Doe',
        email: 'jane@example.com',
        organizationName: 'Acme',
        password: 'password123',
      };
      const mockRes = { cookie: jest.fn(), status: jest.fn() };

      const result = await controller.register(dto as any, mockRes as any);

      expect(result).toEqual(mockProfile);
      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.cookie).toHaveBeenCalledWith('token', 'signed-token', expect.any(Object));
    });
  });
});
