import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsStrongPassword,
  IsUUID,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { roles_enum, status_enum } from '@prisma/client';

export class RegisterUserDto {
  @ApiProperty({
    description: 'Correo electrónico del usuario',
    example: 'usuario@ejemplo.com',
    format: 'email',
  })
  @IsEmail()
  @IsString()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'Nombre de usuario',
    example: 'usuario123',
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
  @IsNotEmpty()
  @IsStrongPassword()
  password: string;

  @ApiProperty({
    description: 'Roles asignados al usuario',
    example: ['ADMIN', 'USER'],
    isArray: true,
    enum: roles_enum,
    type: String,
  })
  @IsNotEmpty({ each: true })
  @IsArray()
  @IsEnum(roles_enum, {
    message: `roles must be one of the following values: ${Object.values(roles_enum).join(', ')}`,
    each: true,
  })
  roles: roles_enum[];

  @ApiProperty({
    description: 'Sucursal a la que pertenece el usuario',
    example: 'a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6',
  })
  @IsNotEmpty()
  @IsUUID()
  branchOfficeId: string;

  /*   @ApiPropertyOptional({
    description: 'Sucursales permitidas para el usuario',
    example: ['a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6'],
  })
  @IsArray()
  @IsUUID(undefined, { each: true })
  @IsOptional()
  allowedBranchOffices?: string[]; */

  @ApiPropertyOptional({
    description: 'Estado del usuario',
    example: 'active',
  })
  @IsString()
  @IsEnum(status_enum, {
    message: `status_enum must be one of the following values: ${Object.values(status_enum).join(', ')}`,
  })
  @IsOptional()
  status?: status_enum = status_enum.ACTIVE;

  @ApiPropertyOptional({
    description: '¿El usuario está activo?',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean = true;
}
