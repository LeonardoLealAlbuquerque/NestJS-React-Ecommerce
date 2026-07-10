export class CreateProductResponseDto {
  id: string;
  name: string;
  price: number;
  quantity: number;
  brand: string;
  description: string;
  images: string[];
  isActive: boolean;
  createdAt: Date;
}
