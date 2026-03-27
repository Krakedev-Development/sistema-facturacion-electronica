import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsStrongPassword,
  IsUUID,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginUserDto {
  @ApiProperty({
    description: 'Correo electrónico o nombre de usuario del usuario',
    example: 'usuario@ejemplo.com o usuario123',
    format: 'email o string',
  })
  @IsString()
  @IsNotEmpty()
  username: string;

  @ApiProperty({
    description: 'Contraseña del usuario (debe ser fuerte)',
    example: 'MiContraseña123!',
    minLength: 8,
  })
  @IsString()
  password: string;

  @ApiProperty({
    description:
      'Sucursal a la que pertenece el usuario (opcional para SUPERADMIN)',
    example: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  branchOfficeId?: string;
}
