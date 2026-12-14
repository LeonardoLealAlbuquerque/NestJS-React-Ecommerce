import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { describe, expect, it } from '@jest/globals';
import { CreateOrderDto } from './create-order.dto';
import { BadRequestException, ValidationPipe } from '@nestjs/common';

describe('CreateOrderDto', () => {
  it('accepts a complete checkout address', () => {
    const dto = plainToInstance(CreateOrderDto, {
      shippingAddress: {
        cep: '12345-678',
        street: 'Rua das Flores',
        number: '100',
        district: 'Centro',
        city: 'São Paulo',
        state: 'sp',
      },
    });

    expect(validateSync(dto)).toHaveLength(0);
  });

  it('rejects missing or malformed address fields', () => {
    const dto = plainToInstance(CreateOrderDto, {
      shippingAddress: {
        cep: '123',
        street: '',
        number: '',
        district: '',
        city: '',
        state: 'São Paulo',
      },
    });

    expect(validateSync(dto).length).toBeGreaterThan(0);
  });

  it('rejects a payload without shipping address', () => {
    const dto = plainToInstance(CreateOrderDto, {});

    expect(validateSync(dto).length).toBeGreaterThan(0);
  });

  it('rejects unknown fields at the global ValidationPipe level', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });

    await expect(
      pipe.transform(
        {
          shippingAddress: {
            cep: '12345678',
            street: 'Rua das Flores',
            number: '100',
            district: 'Centro',
            city: 'São Paulo',
            state: 'SP',
            unexpected: 'value',
          },
          unexpected: 'value',
        },
        { type: 'body', metatype: CreateOrderDto, data: '' },
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
