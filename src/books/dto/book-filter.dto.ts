import { IsOptional, IsString, IsUUID, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '../../common/dto/pagination.dto';

/**
 * Usa o valor bruto (`obj[key]`) porque, com `enableImplicitConversion`,
 * o class-transformer já converte `'false'` em `Boolean('false') === true`
 * antes do @Transform.
 */
const toOptionalBoolean = ({
  obj,
  key,
}: {
  obj: Record<string, unknown>;
  key: string;
}): boolean | undefined => {
  const raw = obj[key];
  if (raw === 'true' || raw === true || raw === 1 || raw === '1') return true;
  if (raw === 'false' || raw === false || raw === 0 || raw === '0')
    return false;
  return undefined;
};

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
  @Transform(toOptionalBoolean)
  @IsBoolean()
  hasRead?: boolean;

  @ApiPropertyOptional({
    example: true,
    description:
      'Filtrar livros marcados como comprados pelo usuário autenticado',
  })
  @IsOptional()
  @Transform(toOptionalBoolean)
  @IsBoolean()
  haveBought?: boolean;
}
