import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { describe, expect, it } from '@jest/globals';
import { ProductQueryDto } from './product-query.dto';

describe('ProductQueryDto', () => {
  it.each([
    ['true', true],
    ['false', false],
  ])('transforms isActive=%s to a boolean', (value, expected) => {
    const query = plainToInstance(ProductQueryDto, { isActive: value });

    expect(query.isActive).toBe(expected);
    expect(validateSync(query)).toHaveLength(0);
  });

  it('rejects invalid active filters and invalid pagination values', () => {
    const query = plainToInstance(ProductQueryDto, {
      isActive: 'yes',
      page: '0',
      limit: '101',
    });

    expect(validateSync(query).map((error) => error.property)).toEqual(
      expect.arrayContaining(['isActive', 'page', 'limit']),
    );
  });
});
