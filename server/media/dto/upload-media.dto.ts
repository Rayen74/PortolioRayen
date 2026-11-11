import { IsOptional, IsString, IsBoolean, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class UploadMediaDto {
  @ApiPropertyOptional({ description: 'Associated Project ID' })
  @IsOptional()
  @IsString()
  projectId?: string;

  @ApiPropertyOptional({ description: 'Target media slot', enum: ['cover', 'video', 'gallery'], default: 'cover' })
  @IsOptional()
  @IsString()
  @IsIn(['cover', 'video', 'gallery'])
  mediaType?: 'cover' | 'video' | 'gallery';

  @ApiPropertyOptional({ description: 'Whether this file is a cover image for the project (legacy support)', default: true })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isCover?: boolean;

  @ApiPropertyOptional({ description: 'Alternative description text for accessibility' })
  @IsOptional()
  @IsString()
  altText?: string;
}

