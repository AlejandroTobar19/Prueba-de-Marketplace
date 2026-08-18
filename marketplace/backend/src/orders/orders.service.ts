import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { CheckoutDto } from './dto/checkout.dto';
import { PaymentsService } from '../payments/payments.service';

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private paymentsService: PaymentsService,
  ) {}

  /**
   * checkout()
   * -----------------------------------------------------------------------
   * Esta es la operación más crítica de todo el marketplace. Pasos:
   *
   * 1. Traer todos los productos pedidos, validar que existan y tengan stock.
   * 2. Agrupar los items POR TIENDA (storeId) — acá nace el concepto de
   *    SubOrder que definimos en el schema.
   * 3. Ejecutar TODO dentro de una transacción de Prisma ($transaction):
   *    - crear la Order
   *    - crear un SubOrder por cada tienda involucrada
   *    - crear los OrderItems
   *    - DESCONTAR el stock de cada producto
   *
   * ¿Por qué transacción? Porque si el paso "descontar stock" fallara para
   * el segundo producto (ej: otro comprador se lo llevó justo antes, una
   * race condition real en e-commerce), NO queremos que la Order ni el
   * primer descuento de stock queden a medio confirmar. $transaction
   * garantiza que o se aplica todo, o se revierte todo (rollback automático).
   */
  async checkout(buyerId: string, dto: CheckoutDto) {
    const productIds = dto.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      include: { store: true },
    });

    if (products.length !== productIds.length) {
      throw new NotFoundException('Uno o más productos no existen o no están disponibles');
    }

    // Validamos stock ANTES de tocar la BD. Falla rápido con un mensaje
    // claro en vez de dejar que la transacción explote a mitad de camino.
    for (const item of dto.items) {
      const product = products.find((p) => p.id === item.productId)!;
      if (product.stock < item.quantity) {
        throw new BadRequestException(
          `Stock insuficiente para "${product.name}". Disponible: ${product.stock}`,
        );
      }
    }

    // Agrupamos los items por tienda: este Map es la estructura intermedia
    // que nos permite armar un SubOrder por cada vendedor involucrado.
    const itemsByStore = new Map<string, { productId: string; quantity: number }[]>();
    for (const item of dto.items) {
      const product = products.find((p) => p.id === item.productId)!;
      const list = itemsByStore.get(product.storeId) ?? [];
      list.push(item);
      itemsByStore.set(product.storeId, list);
    }

    const totalCents = dto.items.reduce((sum, item) => {
      const product = products.find((p) => p.id === item.productId)!;
      return sum + product.priceCents * item.quantity;
    }, 0);

    // ---- Transacción atómica ----
    const order = await this.prisma.$transaction(async (tx) => {
      const createdOrder = await tx.order.create({
        data: {
          buyerId,
          totalCents,
          shippingAddress: {
            street: dto.street,
            city: dto.city,
            state: dto.state,
            zipCode: dto.zipCode,
            country: dto.country,
          },
        },
      });

      for (const [storeId, items] of itemsByStore.entries()) {
        const subtotalCents = items.reduce((sum, item) => {
          const product = products.find((p) => p.id === item.productId)!;
          return sum + product.priceCents * item.quantity;
        }, 0);

        const subOrder = await tx.subOrder.create({
          data: { orderId: createdOrder.id, storeId, subtotalCents },
        });

        for (const item of items) {
          const product = products.find((p) => p.id === item.productId)!;

          await tx.orderItem.create({
            data: {
              subOrderId: subOrder.id,
              productId: product.id,
              // Snapshot: guardamos nombre y precio TAL COMO ESTABAN al
              // momento de la compra, para que el historial no cambie si
              // el vendedor edita el producto después.
              productName: product.name,
              unitPriceCents: product.priceCents,
              quantity: item.quantity,
            },
          });

          // DECISIÓN: usamos `decrement` en vez de leer el stock y volver a
          // escribir un número calculado en la app. `decrement` es una
          // operación atómica a nivel de base de datos — evita race
          // conditions donde dos compradores leen "stock: 5" al mismo
          // tiempo y ambos restan a partir de ese mismo valor viejo.
          await tx.product.update({
            where: { id: product.id },
            data: { stock: { decrement: item.quantity } },
          });
        }
      }

      return createdOrder;
    });

    // El pago se procesa DESPUÉS de confirmar la transacción de inventario.
    // Es una decisión deliberada para este MVP: reservamos el stock primero
    // (evita sobreventa) y simulamos el pago después. En producción con
    // pagos reales, esto normalmente se invierte o se maneja con un estado
    // "reservado" temporal — lo explico en el README como próximo paso.
    const payment = await this.paymentsService.simulatePayment(order.id, totalCents);

    return this.findOne(buyerId, order.id, payment);
  }

  async findOne(buyerId: string, orderId: string, paymentOverride?: unknown) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, buyerId },
      include: {
        subOrders: { include: { items: true, store: { select: { name: true } } } },
        payment: true,
      },
    });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    return paymentOverride ? { ...order, payment: paymentOverride } : order;
  }

  async findAllForBuyer(buyerId: string) {
    return this.prisma.order.findMany({
      where: { buyerId },
      include: { subOrders: { include: { items: true, store: { select: { name: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Vista para el vendedor: sus sub-órdenes, no las órdenes completas de
  // otros vendedores. Esto es clave en multi-vendor: un vendedor NUNCA debe
  // ver qué compró otro comprador a otro vendedor dentro del mismo Order.
  async findAllForStore(storeId: string) {
    return this.prisma.subOrder.findMany({
      where: { storeId },
      include: { items: true, order: { select: { buyer: { select: { fullName: true } }, shippingAddress: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
