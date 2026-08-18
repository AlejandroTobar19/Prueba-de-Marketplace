import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // DECISIÓN: ValidationPipe global con estas opciones específicas:
  // - whitelist: true       -> elimina del objeto cualquier campo que NO
  //   esté declarado en el DTO. Sin esto, alguien podría mandar un campo
  //   extra como `isVerified: true` en el body de creación de producto y,
  //   dependiendo de cómo esté armado el service, terminar filtrándose.
  // - forbidNonWhitelisted -> en vez de solo ignorar el campo extra, RECHAZA
  //   el request con 400. Más seguro: preferimos avisar explícitamente que
  //   hay un campo no esperado, en vez de fallar en silencio.
  // - transform: true       -> convierte automáticamente los tipos primitivos
  //   del body (ej: "5" en JSON) al tipo declarado en el DTO (number),
  //   necesario para que las validaciones @IsInt() etc. funcionen bien.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // DECISIÓN: CORS abierto en dev. En producción, restringir a los dominios
  // reales del frontend (ver nota en README sobre variables de entorno).
  app.enableCors();

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`🚀 API corriendo en http://localhost:${port}`);
}
bootstrap();
