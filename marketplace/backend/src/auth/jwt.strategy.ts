import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

// DECISIÓN: usamos Passport (passport-jwt) en vez de escribir un middleware
// manual que decodifique el header Authorization. Passport es el estándar
// de facto en el ecosistema Node/Nest, está probado en producción por miles
// de proyectos, y se integra nativamente con los Guards de Nest (@UseGuards).
// Reinventar esto a mano es reinventar una rueda de seguridad — mala idea.
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false, // los tokens vencidos se rechazan automáticamente
      secretOrKey: process.env.JWT_SECRET,
    });
  }

  // Lo que retorna esta función queda disponible como `req.user` en
  // cualquier controller que use @UseGuards(AuthGuard('jwt')).
  async validate(payload: { sub: string; role: string }) {
    return { userId: payload.sub, role: payload.role };
  }
}
