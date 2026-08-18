import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, productId: string, data: { rating: number; comment?: string }) {
    if (data.rating < 1 || data.rating > 5) {
      throw new BadRequestException('El rating debe ser entre 1 y 5');
    }

    // DECISIÓN: verificamos que el usuario haya comprado efectivamente el
    // producto antes de dejarlo reseñar. Esto es lo que se llama "verified
    // purchase" — le da mucho más peso y confianza a las reviews del
    // marketplace, y es el estándar en Amazon/MercadoLibre.
    const hasPurchased = await this.prisma.orderItem.findFirst({
      where: {
        productId,
        subOrder: { order: { buyerId: userId } },
      },
    });
    if (!hasPurchased) {
      throw new BadRequestException('Solo podés reseñar productos que hayas comprado');
    }

    const existing = await this.prisma.review.findUnique({
      where: { productId_userId: { productId, userId } },
    });
    if (existing) throw new ConflictException('Ya reseñaste este producto');

    return this.prisma.review.create({
      data: { productId, userId, rating: data.rating, comment: data.comment },
    });
  }
}
