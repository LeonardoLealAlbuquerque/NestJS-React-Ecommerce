import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';
import { AddressDto } from 'src/profile/dto/address.dto';

export class CreateOrderDto {
  // O endereço de entrega é opcional aqui porque será puxado do perfil do usuário
  @ValidateNested()
  @Type(() => AddressDto)
  shippingAddress?: AddressDto;
}
