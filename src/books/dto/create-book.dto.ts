import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsOptional,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBookDto {
  @ApiProperty({ example: 'Naruto Vol. 1' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'The start of the ninja journey.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(900)
  description: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  @IsNotEmpty()
  collection_id: string;

  @ApiPropertyOptional({ example: '2003-03-03' })
  @IsOptional()
  publishedAt?: string;

  @ApiPropertyOptional({ example: 'Shueisha' })
  @IsOptional()
  @IsString()
  company?: string;

  @ApiPropertyOptional({ example: 'Panini' })
  @IsOptional()
  @IsString()
  licensor?: string;

  @ApiPropertyOptional({ example: 'Shonen' })
  @IsOptional()
  @IsString()
  gender?: string;

  @ApiPropertyOptional({ example: 192 })
  @Transform(({ value }) => (value !== undefined ? Number(value) : undefined))
  @IsOptional()
  @IsNumber()
  pages?: number;

  @ApiPropertyOptional({ example: 29.9 })
  @Transform(({ value }) => (value !== undefined ? Number(value) : undefined))
  @IsOptional()
  @IsNumber()
  price?: number;
}
