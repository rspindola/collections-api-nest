import { IsNotEmpty, IsString, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCollectionDto {
  @ApiProperty({ example: 'My Manga Collection' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'All my manga volumes' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: 'Panini' })
  @IsString()
  @IsNotEmpty()
  licensor: string;

  @ApiProperty({ example: 'Ongoing' })
  @IsString()
  @IsNotEmpty()
  status: string;

  @ApiProperty({ example: 'Shonen' })
  @IsString()
  @IsNotEmpty()
  gender: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  @IsNotEmpty()
  category_id: string;
}
