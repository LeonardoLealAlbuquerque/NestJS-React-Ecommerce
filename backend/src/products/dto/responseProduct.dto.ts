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
  updatedAt: Date;
  updatedBy?: {
    id: string;
    name: string;
  };
  description: string | null;
  price: number;
  currentPrice: number;
  discountPercentage?: number;
  hasPromotion: boolean;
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