import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { REQUEST_TOKEN_PAYLOAD_KEY } from '../auth.constants';
import { RolesGuard } from './roles.guard';
import { UserRole } from 'src/user/entities/user.entity';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: jest.Mocked<Pick<Reflector, 'getAllAndOverride'>>;

  beforeEach(() => {
    reflector = {
      getAllAndOverride: jest.fn(),
    };
    guard = new RolesGuard(reflector as unknown as Reflector);
  });

  it('rejects an authenticated customer for an admin route', () => {
    reflector.getAllAndOverride.mockReturnValue([UserRole.ADMIN]);
    const context = {
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({
        getRequest: () => ({
          [REQUEST_TOKEN_PAYLOAD_KEY]: {
            sub: 'customer-1',
            role: UserRole.CUSTOMER,
          },
        }),
      }),
    } as unknown as ExecutionContext;

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('allows an admin for an admin route', () => {
    reflector.getAllAndOverride.mockReturnValue([UserRole.ADMIN]);
    const context = {
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({
        getRequest: () => ({
          [REQUEST_TOKEN_PAYLOAD_KEY]: {
            sub: 'admin-1',
            role: UserRole.ADMIN,
          },
        }),
      }),
    } as unknown as ExecutionContext;

    expect(guard.canActivate(context)).toBe(true);
  });

  it('does not apply role metadata to public routes', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    const context = {
      getHandler: () => undefined,
      getClass: () => undefined,
    } as unknown as ExecutionContext;

    expect(guard.canActivate(context)).toBe(true);
  });
});
