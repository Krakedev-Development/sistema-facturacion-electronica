import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './application/services/auth.service';
import { AuthController } from './infrastructure/controllers/auth.controller';
import { AuthGuard } from './infrastructure/controllers/guards/auth.guard';
import { RolesGuard } from './infrastructure/controllers/guards/roles.guard';
import { JwtStrategy } from './infrastructure/strategies/jwt.strategy';
import { AuthRepositoryAdapter } from './infrastructure/adapters/persistence/auth-repository.adapter';

@Module({
  imports: [
    // Registrar PassportModule para usar estrategias de autenticación
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET || 'your_jwt_secret_key',
      // signOptions removido - expiresIn se configura explícitamente en auth.service usando variables de entorno
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthGuard,
    RolesGuard,
    JwtStrategy, // Registrar la estrategia JWT
    AuthRepositoryAdapter,
    {
      provide: 'AuthRepositoryPort',
      useClass: AuthRepositoryAdapter,
    },
  ],
  exports: [
    AuthService,
    AuthGuard,
    RolesGuard,
    JwtStrategy, // Exportar la estrategia para uso en otros módulos
    AuthRepositoryAdapter,
    'AuthRepositoryPort',
  ],
})
export class AuthModule {}
