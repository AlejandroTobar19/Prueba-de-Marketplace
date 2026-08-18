import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

/**
 * PaymentsService (modo SIMULADO)
 * -------------------------------------------------------------------------
 * DECISIÓN: este servicio expone un método `simulatePayment` con la MISMA
 * forma que tendría un método real `processPayment(orderId, amountCents)`
 * llamando a Stripe. La idea es que cuando integres el gateway real, el
 * resto del sistema (OrdersService) no cambie ni una línea — solo
 * reemplazás la implementación interna de este servicio.
 *
 * Esto es el patrón "puerto y adaptador" (arquitectura hexagonal) aplicado
 * de forma pragmática: no necesitás una interfaz TypeScript formal ni un
 * framework de DI complejo para beneficiarte de la idea — alcanza con
 * aislar la responsabilidad en un servicio con un contrato de entrada/salida
 * estable.
 *
 * Simulamos un 95% de éxito para que puedas probar también el flujo de
 * pago fallido sin depender de un mock aleatorio poco realista.
 */
@Injectable()
export class PaymentsService {
  constructor(private prisma: PrismaService) {}

  async simulatePayment(orderId: string, amountCents: number) {
    const isSuccess = Math.random() < 0.95;

    return this.prisma.payment.create({
      data: {
        orderId,
        provider: 'SIMULATED',
        providerRef: `SIM-${Date.now()}`,
        amountCents,
        status: isSuccess ? 'SIMULATED_SUCCESS' : 'SIMULATED_FAILED',
      },
    });
  }

  // -------------------------------------------------------------------
  // CUANDO INTEGRES STRIPE, este sería el reemplazo real de arriba:
  //
  // async processPayment(orderId: string, amountCents: number) {
  //   const intent = await stripe.paymentIntents.create({
  //     amount: amountCents,
  //     currency: 'usd',
  //     metadata: { orderId },
  //   });
  //   return this.prisma.payment.create({
  //     data: {
  //       orderId,
  //       provider: 'stripe',
  //       providerRef: intent.id,
  //       amountCents,
  //       status: intent.status === 'succeeded' ? 'SIMULATED_SUCCESS' : 'PENDING',
  //     },
  //   });
  // }
  // -------------------------------------------------------------------
}
