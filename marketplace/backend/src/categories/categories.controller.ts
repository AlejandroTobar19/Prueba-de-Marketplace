import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CategoriesService } from './categories.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@Controller('categories')
export class CategoriesController {
  constructor(private categoriesService: CategoriesService) {}

  @Get()
  findAll() {
    return this.categoriesService.findAll();
  }

  // DECISIÓN: solo ADMIN crea categorías. Si dejáramos que cualquier
  // vendedor cree categorías libremente, en poco tiempo el catálogo tendría
  // "Proteínas", "proteinas", "Proteína en polvo" como 3 categorías
  // distintas — un problema clásico de taxonomía descontrolada.
  @Post()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  create(@Body() body: { name: string; slug: string }) {
    return this.categoriesService.create(body);
  }
}
