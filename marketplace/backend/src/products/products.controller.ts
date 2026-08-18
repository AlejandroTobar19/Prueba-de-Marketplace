import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ProductsService } from './products.service';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@Controller('products')
export class ProductsController {
  constructor(private productsService: ProductsService) {}

  // DECISIÓN: estas dos rutas NO tienen @UseGuards. El catálogo es público
  // a propósito — nadie debería necesitar loguearse para ver qué suplementos
  // hay a la venta. Solo las rutas de escritura (crear/editar/borrar) piden auth.
  @Get()
  findAll(@Query('categoryId') categoryId?: string, @Query('storeId') storeId?: string, @Query('search') search?: string) {
    return this.productsService.findAll({ categoryId, storeId, search });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  // DECISIÓN: dos guards en cadena. AuthGuard('jwt') verifica que el token
  // sea válido y puebla `req.user`. RolesGuard, que corre después, lee
  // `req.user.role` y lo compara contra @Roles('VENDOR'). El orden importa:
  // RolesGuard necesita que AuthGuard ya haya corrido.
  @Post()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('VENDOR')
  create(@Req() req, @Body() dto: CreateProductDto) {
    return this.productsService.create(req.user.userId, dto);
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('VENDOR')
  update(@Req() req, @Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productsService.update(req.user.userId, id, dto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('VENDOR')
  remove(@Req() req, @Param('id') id: string) {
    return this.productsService.remove(req.user.userId, id);
  }
}
