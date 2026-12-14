import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ApiErrorResponseDto } from '../dto/api-error-response.dto';

function normalizeString(value: unknown): string | undefined {
  if (Object.prototype.toString.call(value) !== '[object String]') {
    return undefined;
  }
  return String(value);
}

function normalizeMessage(
  value: unknown,
): ApiErrorResponseDto['message'] | undefined {
  const message = normalizeString(value);
  if (message !== undefined) {
    return message;
  }

  if (Object.prototype.toString.call(value) !== '[object Array]') {
    return undefined;
  }

  const messages = Object.values(Object(value)).map(normalizeString);
  if (messages.some((entry) => entry === undefined)) {
    return undefined;
  }

  return messages.filter((entry): entry is string => entry !== undefined);
}

function isHttpException(exception: unknown): exception is HttpException {
  const candidate = Object(exception);
  return 'getStatus' in candidate && 'getResponse' in candidate;
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    if (isHttpException(exception)) {
      const statusCode = exception.getStatus();
      const body = exception.getResponse();
      const errorResponse = this.toHttpErrorResponse(
        exception,
        statusCode,
        body,
      );

      if (request.path === '/api/v1/payments/mercado-pago/webhook') {
        const messages = Array.isArray(errorResponse.message)
          ? errorResponse.message
          : [errorResponse.message];
        const safeMessage = messages
          .join('; ')
          .replace(/[\r\n\t]/g, ' ')
          .slice(0, 300);
        const logMessage = `Handled webhook exception for ${request.method} ${request.path} (${statusCode}): ${safeMessage}`;

        if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
          this.logger.error(logMessage);
        } else {
          this.logger.warn(logMessage);
        }
      }

      response.status(statusCode).json(errorResponse);
      return;
    }

    this.logger.error(
      `Unhandled exception for ${request.method} ${request.url}`,
      String(exception),
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
      error: 'Internal Server Error',
    } satisfies ApiErrorResponseDto);
  }

  private toHttpErrorResponse(
    exception: HttpException,
    statusCode: number,
    body: string | object,
  ): ApiErrorResponseDto {
    const statusName = HttpStatus[statusCode];
    const responseBody = Object(body);
    const errorResponse: ApiErrorResponseDto = {
      statusCode,
      message: exception.message,
      error: statusName || exception.name,
    };

    if ('message' in responseBody) {
      errorResponse.message =
        normalizeMessage(responseBody.message) ?? errorResponse.message;
    }
    if ('error' in responseBody) {
      errorResponse.error =
        normalizeString(responseBody.error) ?? errorResponse.error;
    }

    return errorResponse;
  }
}
