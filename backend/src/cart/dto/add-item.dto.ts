import { IsNumber, IsUUID, Min } from "class-validator";

export class AddItemDto {

    @IsUUID()
    readonly productId: string;

    @IsNumber()
    @Min(1)
    readonly quantity: number;
}
