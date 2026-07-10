import { IsDateString, IsNumber, IsString, Max, Min } from 'class-validator';

export class CreatePromotionDto {
  @IsString()
  title: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  discountPercentage: number;

  @IsDateString()
  startDate: Date;

  @IsDateString()
  endDate: Date;
}
