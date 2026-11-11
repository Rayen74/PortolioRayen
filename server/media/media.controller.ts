import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Inject,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiResponse } from '@nestjs/swagger';
import { AdminAuthGuard } from '../auth/guards/admin-auth.guard';
import { MediaService } from './media.service';
import type { MulterFile } from './media.service';
import { UploadMediaDto } from './dto/upload-media.dto';

@ApiTags('Admin Media')
@Controller('api/admin/media')
@UseGuards(AdminAuthGuard)
export class MediaController {
  constructor(
    @Inject(MediaService) private readonly mediaService: MediaService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all media assets stored in Neon S3' })
  listMedia(@Query('type') type?: string) {
    return this.mediaService.listMedia(type);
  }

  @Post('upload')
  @ApiOperation({ summary: 'Upload an image or media asset to Neon Object Storage' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  uploadFile(
    @UploadedFile() file: MulterFile,
    @Body() dto: UploadMediaDto,
  ) {
    return this.mediaService.uploadFile(file, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a media asset from storage and database' })
  deleteFile(@Param('id') id: string) {
    return this.mediaService.deleteFile(id);
  }
}
