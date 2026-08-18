import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { PrismaService } from '../common/prisma.service';

@Controller('users')
export class UsersController {
  constructor(private prisma: PrismaService) {}

  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  async me(@Req() req) {
    // DECISIÓN: usamos `select` explícito para NUNCA devolver el
    // passwordHash, aunque sea un hash y no la password en texto plano.
    // Es una capa extra de defensa: si alguien agrega un `include` a lo loco
    // en el futuro, este endpoint específico sigue blindado por el `select`.
    return this.prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { id: true, email: true, fullName: true, role: true, createdAt: true },
    });
  }
}
