import { User } from "src/user/entities/user.entity";

export class ResponseProductDto {
  id: string;
  name: string;
  createdBy: {
    id: string;
    name: string;
  };
  quantity: number;
  brand: string;
  createdAt: Date;
  updatedAt?: Date;
  updatedBy?: User;
  description: string;

  price: number;
  currentPrice: number;

  discountPercentage?: number;
  hasPromotion?: boolean;

  images: string[];
  isActive: boolean;
}

export class PaginatedProductsResponseDto {
  items: ResponseProductDto[];
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}