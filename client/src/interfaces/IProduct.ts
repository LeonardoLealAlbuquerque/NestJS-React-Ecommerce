export interface IProduct {
    id: string;
    name: string;
    createdBy: string;
    images: string[];
    currentPrice: number;
    fullPrice:number;
    quantity: number;
    discountPercentage: number;
    brand: string;
    description: string;
    hasPromotion: boolean;

}