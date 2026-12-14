interface IProductBase {
  id: string;
  name: string;
  createdBy: {
    id: string;
    name: string;
  };
  quantity: number;
  brand: string;
  createdAt: string;
  updatedAt: string;
  updatedBy?: {
    id: string;
    name: string;
  };
  description: string | null;
  price: number;
  currentPrice: number;
  images: string[];
  isActive: boolean;
}

export type IProduct = IProductBase &
  (
    | { hasPromotion: true; discountPercentage: number }
    | { hasPromotion: false; discountPercentage?: never }
  );