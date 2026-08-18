import { Type } from 'class-transformer';
import { ValidateNested, IsArray, ArrayMinSize, IsUUID, IsInt, Min, IsString } from 'class-validator';

class CartItemDto {
  @IsUUID()
  productId: string;

  @IsInt()
  @Min(1)
  quantity: number;
}

export class CheckoutDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'El carrito no puede estar vacío' })
  @ValidateNested({ each: true })
  @Type(() => CartItemDto)
  items: CartItemDto[];

  // DECISIÓN: recibimos la dirección como texto plano del formulario de
  // checkout, no un addressId. ¿Por qué no reusar el modelo Address del
  // usuario? Porque queremos permitir "comprar como invitado con otra
  // dirección" sin forzar que primero guarde una Address. Simplifica el
  // flujo de checkout. Guardamos el snapshot igual en Order.shippingAddress.
  @IsString() street: string;
  @IsString() city: string;
  @IsString() state: string;
  @IsString() zipCode: string;
  @IsString() country: string;
}
