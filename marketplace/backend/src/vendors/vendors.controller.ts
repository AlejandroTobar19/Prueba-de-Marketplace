import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { VendorsService } from './vendors.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@Controller('stores')
export class VendorsController {
  constructor(private vendorsService: VendorsService) {}

  @Post()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('VENDOR')
  create(@Req() req, @Body() body: { name: string; description?: string }) {
    return this.vendorsService.createStore(req.user.userId, body);
  }

  @Get('mine')
  @UseGuards(AuthGuard('jwt'))
  myStore(@Req() req) {
    return this.vendorsService.myStore(req.user.userId);
  }

  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.vendorsService.findBySlug(slug);
  }

  @Patch(':id/verify')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  verify(@Param('id') id: string) {
    return this.vendorsService.verifyStore(id);
  }
}
