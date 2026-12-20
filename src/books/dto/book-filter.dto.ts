import { IsOptional, IsString, IsUUID, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class BookFilterDto extends PaginationDto {
  @ApiPropertyOptional({
    example: 'Naruto',
    description: 'Termo de busca por nome ou descrição do livro',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'Filtrar livros pertencentes a uma coleção específica',
  })
  @IsOptional()
  @IsUUID()
  collection_id?: string;

  @ApiPropertyOptional({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'Filtrar livros por categoria temática (via coleção)',
  })
  @IsOptional()
  @IsUUID()
  category_id?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Filtrar livros marcados como lidos pelo usuário autenticado',
  })
  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' || value === true || value === 1 || value === '1'
      ? true
      : value === 'false' || value === false || value === 0 || value === '0'
        ? false
        : undefined,
  )
  @IsBoolean()
  hasRead?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      'Filtrar livros marcados como comprados pelo usuário autenticado',
  })
  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' || value === true || value === 1 || value === '1'
      ? true
      : value === 'false' || value === false || value === 0 || value === '0'
        ? false
        : undefined,
  )
  @IsBoolean()
  haveBought?: boolean;
}
