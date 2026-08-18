import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './jwt.strategy';
import { RolesGuard } from './roles.guard';

@Module({
  imports: [
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      // DECISIÓN: expiración corta (2h). Para un marketplace real,
      // agregaríamos refresh tokens (token de larga duración guardado
      // seguro, que permite pedir nuevos access tokens sin re-loguear).
      // Lo dejamos como mejora futura documentada en el README para no
      // añadir complejidad antes de tener el core funcionando.
      signOptions: { expiresIn: '2h' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, RolesGuard],
  exports: [RolesGuard],
})
export class AuthModule {}
