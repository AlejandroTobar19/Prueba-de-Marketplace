import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { OrdersService } from './orders.service';
import { CheckoutDto } from './dto/checkout.dto';
import { PrismaService } from '../common/prisma.service';
import { ForbiddenException } from '@nestjs/common';

@Controller('orders')
@UseGuards(AuthGuard('jwt')) // TODO lo relacionado a órdenes requiere estar logueado
export class OrdersController {
  constructor(
    private ordersService: OrdersService,
    private prisma: PrismaService,
  ) {}

  @Post('checkout')
  checkout(@Req() req, @Body() dto: CheckoutDto) {
    return this.ordersService.checkout(req.user.userId, dto);
  }

  @Get('mine')
  findMine(@Req() req) {
    return this.ordersService.findAllForBuyer(req.user.userId);
  }

  @Get(':id')
  findOne(@Req() req, @Param('id') id: string) {
    return this.ordersService.findOne(req.user.userId, id);
  }

  // DECISIÓN: en vez de un rol @Roles('VENDOR') acá, resolvemos la Store del
  // usuario y filtramos por su storeId. Esto además de autorizar, ACOTA los
  // datos: un vendedor jamás puede pedir "dame las sub-órdenes de la tienda X"
  // pasando un storeId ajeno, porque el storeId se deriva de su propio user.
  @Get('store/mine')
  async findStoreOrders(@Req() req) {
    const store = await this.prisma.store.findUnique({ where: { ownerId: req.user.userId } });
    if (!store) throw new ForbiddenException('No tenés una tienda asociada');
    return this.ordersService.findAllForStore(store.id);
  }
}
