import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

// DECISIÓN: @Global() para no tener que importar PrismaModule en cada
// módulo de dominio (Users, Products, Orders...). Es un trade-off consciente:
// perdemos algo de explicitud (no ves el import en cada módulo) pero ganamos
// evitar boilerplate repetido en 8 módulos distintos. Para un proyecto de
// este tamaño, vale la pena.
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
