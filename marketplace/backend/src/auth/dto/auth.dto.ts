import { IsEmail, IsString, MinLength, IsIn } from 'class-validator';

// DECISIÓN: usamos class-validator + DTOs en vez de validar "a mano" dentro
// del controller. Ventajas:
// - Nest aplica la validación automáticamente vía ValidationPipe global
//   (la configuramos en main.ts), así el controller nunca recibe datos sucios.
// - Los errores de validación quedan estandarizados (400 Bad Request con
//   detalle de qué campo falló), sin que lo codifiquemos nosotros.
export class RegisterDto {
  @IsEmail({}, { message: 'El email no es válido' })
  email: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  password: string;

  @IsString()
  @MinLength(2, { message: 'El nombre es muy corto' })
  fullName: string;

  // DECISIÓN: permitimos que el usuario elija su rol inicial (BUYER o VENDOR)
  // al registrarse, pero NUNCA aceptamos "ADMIN" desde este endpoint público.
  // Un admin se promueve manualmente en la BD o vía un endpoint protegido
  // aparte — jamás vía self-registration. Este es un detalle de seguridad
  // fácil de pasar por alto y muy grave si se rompe.
  @IsIn(['BUYER', 'VENDOR'], { message: 'Rol inválido' })
  role: 'BUYER' | 'VENDOR';
}

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}
