import { IsString, IsInt, Min, IsOptional, IsUUID, IsBoolean } from 'class-validator';

export class CreateProductDto {
  @IsString()
  name: string;

  @IsString()
  description: string;

  @IsUUID()
  categoryId: string;

  // DECISIÓN: el precio se recibe en centavos desde el cliente también
  // (ej: $19.99 se envía como 1999). Esto mantiene consistencia con cómo
  // se guarda en BD y elimina cualquier ambigüedad de redondeo en la capa
  // de transporte. El frontend es responsable de la conversión visual.
  @IsInt()
  @Min(1, { message: 'El precio debe ser mayor a 0' })
  priceCents: number;

  @IsInt()
  @Min(0)
  stock: number;

  @IsOptional() @IsString() brand?: string;
  @IsOptional() @IsString() servingSize?: string;
  @IsOptional() @IsString() ingredients?: string;
  @IsOptional() @IsString() imageUrl?: string;
}

export class UpdateProductDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsInt() @Min(1) priceCents?: number;
  @IsOptional() @IsInt() @Min(0) stock?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
}
