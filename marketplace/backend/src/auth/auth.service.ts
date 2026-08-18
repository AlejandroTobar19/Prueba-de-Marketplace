import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../common/prisma.service';
import { RegisterDto, LoginDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      // DECISIÓN: mensaje genérico, no "el email ya existe" con detalle de
      // qué específicamente falló en términos que faciliten user enumeration.
      // Igual acá lo dejamos explícito por UX; en un caso de mayor exposición
      // (ej: reseteo de password) sí conviene ser más ambiguo.
      throw new ConflictException('Ya existe una cuenta con ese email');
    }

    // DECISIÓN: bcrypt con costo 12 (default recomendado 2024+). Nunca
    // guardamos la password en texto plano ni con hash débil (MD5/SHA1).
    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        fullName: dto.fullName,
        role: dto.role,
      },
    });

    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });

    // DECISIÓN: mismo mensaje de error tanto si el email no existe como si
    // la password es incorrecta. Si diferenciáramos ("email no encontrado"
    // vs "password incorrecta"), un atacante podría enumerar qué emails
    // están registrados probando uno por uno. Es un detalle chico que
    // importa mucho en seguridad real.
    const invalidCredentialsError = new UnauthorizedException('Credenciales inválidas');

    if (!user) throw invalidCredentialsError;

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) throw invalidCredentialsError;

    return this.buildAuthResponse(user);
  }

  private buildAuthResponse(user: { id: string; email: string; role: string; fullName: string }) {
    // DECISIÓN: el JWT lleva solo `sub` (id) y `role`. NO metemos el email
    // ni el fullName dentro del token. ¿Por qué? El JWT es decodificable por
    // cualquiera (no está encriptado, solo firmado), así que cualquier dato
    // que no quieras exponer si el token se filtra, no debería viajar ahí.
    // Además, si el usuario cambia su nombre, no queremos tokens viejos con
    // el nombre desactualizado dando vueltas hasta que expiren.
    const payload = { sub: user.id, role: user.role };
    const accessToken = this.jwt.sign(payload);

    return {
      accessToken,
      user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
    };
  }
}
