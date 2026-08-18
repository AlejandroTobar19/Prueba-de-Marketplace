import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  // Listado público, con filtros básicos. Cualquiera puede ver el catálogo,
  // por eso este método no pide userId ni valida rol.
  async findAll(params: { categoryId?: string; storeId?: string; search?: string }) {
    return this.prisma.product.findMany({
      where: {
        isActive: true, // nunca mostramos productos despublicados en el catálogo público
        categoryId: params.categoryId,
        storeId: params.storeId,
        name: params.search ? { contains: params.search, mode: 'insensitive' } : undefined,
      },
      include: { store: { select: { name: true, slug: true } }, category: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { store: true, category: true, reviews: { include: { user: { select: { fullName: true } } } } },
    });
    if (!product) throw new NotFoundException('Producto no encontrado');
    return product;
  }

  // DECISIÓN CLAVE: este método recibe `userId` (del JWT, no del body) y
  // busca la Store del usuario. NUNCA confiamos en un storeId que venga del
  // cliente en el body — eso permitiría que cualquier vendedor cree
  // productos "a nombre de" otra tienda solo mandando otro storeId.
  // El storeId SIEMPRE se deriva del usuario autenticado en el backend.
  async create(userId: string, dto: CreateProductDto) {
    const store = await this.prisma.store.findUnique({ where: { ownerId: userId } });
    if (!store) {
      throw new ForbiddenException('Necesitás crear una tienda antes de publicar productos');
    }
    if (!store.isVerified) {
      throw new ForbiddenException('Tu tienda todavía no fue verificada por el equipo de admin');
    }

    const slug = this.slugify(dto.name) + '-' + Math.random().toString(36).slice(2, 7);

    return this.prisma.product.create({
      data: { ...dto, slug, storeId: store.id },
    });
  }

  async update(userId: string, productId: string, dto: UpdateProductDto) {
    const product = await this.assertOwnership(userId, productId);
    return this.prisma.product.update({ where: { id: product.id }, data: dto });
  }

  async remove(userId: string, productId: string) {
    // DECISIÓN: "borrar" un producto en realidad lo desactiva (isActive=false),
    // no hace un DELETE real. Motivo: si el producto ya fue comprado alguna
    // vez, existen OrderItems con FK hacia él. Un DELETE físico rompería esa
    // referencia (o requeriría CASCADE, borrando historial de compras reales,
    // que es inaceptable). El soft-delete es el patrón correcto para
    // cualquier entidad que participa en transacciones históricas.
    await this.assertOwnership(userId, productId);
    return this.prisma.product.update({ where: { id: productId }, data: { isActive: false } });
  }

  // Helper reutilizado por update() y remove(): confirma que el producto
  // exista Y pertenezca a la tienda del usuario autenticado.
  private async assertOwnership(userId: string, productId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: { store: true },
    });
    if (!product) throw new NotFoundException('Producto no encontrado');
    if (product.store.ownerId !== userId) {
      throw new ForbiddenException('Este producto no pertenece a tu tienda');
    }
    return product;
  }

  private slugify(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // quita acentos
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
}
