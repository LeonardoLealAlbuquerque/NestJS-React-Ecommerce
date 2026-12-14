import { ArgumentsHost, BadRequestException, Logger } from '@nestjs/common';
import { describe, expect, it, jest } from '@jest/globals';
import type { Request, Response } from 'express';
import { ApiExceptionFilter } from './api-exception.filter';

function makeHost(path = '/products') {
  const response = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
  const request = { method: 'POST', url: path, path };
  const host = {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as ArgumentsHost;

  return {
    host,
    request: request as Request,
    response: response as unknown as Response,
  };
}

describe('ApiExceptionFilter', () => {
  it('preserves NestJS validation messages in a consistent response', () => {
    const filter = new ApiExceptionFilter();
    const { host, response } = makeHost();

    filter.catch(
      new BadRequestException({
        message: ['name must be longer than or equal to 3 characters'],
        error: 'Bad Request',
        statusCode: 400,
      }),
      host,
    );

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 400,
      message: ['name must be longer than or equal to 3 characters'],
      error: 'Bad Request',
    });
  });

  it('uses the standard envelope for unknown exceptions without exposing details', () => {
    const filter = new ApiExceptionFilter();
    const { host, response } = makeHost();
    const logger = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});

    filter.catch(new Error('database connection string'), host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 500,
      message: 'Internal server error',
      error: 'Internal Server Error',
    });
    expect(logger).toHaveBeenCalled();
    logger.mockRestore();
  });

  it('logs handled webhook errors without logging query parameters', () => {
    const filter = new ApiExceptionFilter();
    const { host, response, request } = makeHost(
      '/api/v1/payments/mercado-pago/webhook',
    );
    request.url += '?data.id=private-payment-id';
    const logger = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});

    filter.catch(
      new BadRequestException(
        'Mercado Pago payment must belong to sandbox mode',
      ),
      host,
    );

    expect(response.status).toHaveBeenCalledWith(400);
    expect(logger).toHaveBeenCalledWith(
      'Handled webhook exception for POST /api/v1/payments/mercado-pago/webhook (400): Mercado Pago payment must belong to sandbox mode',
    );
    expect(logger).not.toHaveBeenCalledWith(
      expect.stringContaining('private-payment-id'),
    );
    logger.mockRestore();
  });
});
