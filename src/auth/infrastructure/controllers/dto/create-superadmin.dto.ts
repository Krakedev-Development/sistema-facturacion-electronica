import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsStrongPassword,
  IsUUID,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSuperAdminDto {
  @ApiProperty({
    description: 'Correo electrónico del SUPERADMIN',
    example: 'superadmin@empresa.com',
    format: 'email',
  })
  @IsEmail()
  @IsString()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'Nombre de usuario del SUPERADMIN',
    example: 'superadmin',
  })
  @IsString()
  @IsNotEmpty()
  username: string;

  @ApiProperty({
    description: 'Contraseña del SUPERADMIN (debe ser fuerte)',
    example: 'SuperAdmin123!',
    minLength: 8,
  })
  @IsString()
  @IsNotEmpty()
  @IsStrongPassword()
  password: string;

  @ApiPropertyOptional({
    description:
      'ID de la sucursal principal (opcional, se asignará automáticamente si no se proporciona)',
    example: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
  })
  @IsUUID()
  @IsOptional()
  branchOfficeId?: string;
}
