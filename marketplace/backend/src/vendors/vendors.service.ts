import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class VendorsService {
  constructor(private prisma: PrismaService) {}

  async createStore(userId: string, data: { name: string; description?: string }) {
    const existing = await this.prisma.store.findUnique({ where: { ownerId: userId } });
    if (existing) throw new ConflictException('Ya tenés una tienda creada');

    const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.random().toString(36).slice(2, 6);

    // DECISIÓN: isVerified queda en `false` por defecto SIEMPRE, sin importar
    // qué mande el body. Solo un admin puede verificar una tienda (ver
    // verifyStore más abajo). Esto es una barrera anti-fraude básica: evita
    // que cualquiera abra una tienda y empiece a vender sin revisión humana.
    return this.prisma.store.create({
      data: { ownerId: userId, name: data.name, description: data.description, slug, isVerified: false },
    });
  }

  async myStore(userId: string) {
    const store = await this.prisma.store.findUnique({ where: { ownerId: userId } });
    if (!store) throw new NotFoundException('No tenés una tienda creada todavía');
    return store;
  }

  // Solo debería exponerse a un endpoint protegido con @Roles('ADMIN')
  async verifyStore(storeId: string) {
    return this.prisma.store.update({ where: { id: storeId }, data: { isVerified: true } });
  }

  async findBySlug(slug: string) {
    const store = await this.prisma.store.findUnique({
      where: { slug },
      include: { products: { where: { isActive: true } } },
    });
    if (!store) throw new NotFoundException('Tienda no encontrada');
    return store;
  }
}
