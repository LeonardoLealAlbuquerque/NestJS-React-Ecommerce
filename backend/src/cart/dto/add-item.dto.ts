import { IsInt, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class AddItemDto {
  @IsUUID()
  readonly productId: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  readonly quantity: number;
}
