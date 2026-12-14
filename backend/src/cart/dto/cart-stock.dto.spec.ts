import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { describe, expect, it } from '@jest/globals';
import { AddItemDto } from './add-item.dto';
import { UpdateCartItemDto } from './update-cart-item.dto';

describe('Cart stock DTOs', () => {
  it('accepts a positive integer quantity', () => {
    const addItem = plainToInstance(AddItemDto, {
      productId: '0fd7f5ad-98b1-4ab3-8a1d-8b8af8e3cfd4',
      quantity: '2',
    });
    const updateItem = plainToInstance(UpdateCartItemDto, { quantity: '2' });

    expect(validateSync(addItem)).toHaveLength(0);
    expect(validateSync(updateItem)).toHaveLength(0);
  });

  it.each(['0', '-1', '1.5'])('rejects invalid quantity %s', (quantity) => {
    const addItem = plainToInstance(AddItemDto, {
      productId: '0fd7f5ad-98b1-4ab3-8a1d-8b8af8e3cfd4',
      quantity,
    });
    const updateItem = plainToInstance(UpdateCartItemDto, { quantity });

    expect(validateSync(addItem).length).toBeGreaterThan(0);
    expect(validateSync(updateItem).length).toBeGreaterThan(0);
  });
});
