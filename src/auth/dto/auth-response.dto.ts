import { ApiProperty } from '@nestjs/swagger';

export class AuthUserDto {
  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'UUID identificador do usuário',
  })
  id: string;

  @ApiProperty({ example: 'John Doe', description: 'Nome do usuário' })
  name: string;

  @ApiProperty({ example: 'user@email.com', description: 'E-mail cadastrado' })
  email: string;

  @ApiProperty({
    example: 'user',
    enum: ['user', 'admin'],
    description: 'Nível de acesso do usuário',
  })
  role: string;

  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description:
      'Token JWT para ser enviado no header Authorization: Bearer <token>',
  })
  access_token: string;
}
