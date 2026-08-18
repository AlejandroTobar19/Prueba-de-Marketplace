import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * PrismaService
 * -------------------------------------------------------------------------
 * DECISIÓN: envolvemos PrismaClient en un servicio de Nest en vez de crear
 * `new PrismaClient()` en cada módulo. Motivos:
 *  1. Nest lo maneja como singleton vía Inyección de Dependencias: una sola
 *     conexión/pool para toda la app, no una por módulo.
 *  2. Podemos enganchar el ciclo de vida de Nest (onModuleInit/onModuleDestroy)
 *     para conectar/desconectar limpiamente, algo importante en tests y en
 *     shutdowns controlados (ej: al desplegar una nueva versión).
 *  3. Si el día de mañana necesitás loguear queries lentas o hacer soft-delete
 *     global, este es el único lugar donde tocás algo.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
