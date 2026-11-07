import { Controller, Get, Res } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import type { Response } from 'express';
import * as path from 'path';
import * as fs from 'fs';

@ApiTags('CV')
@Controller()
export class CvController {
  private getCvPath(): string {
    const primary = path.resolve(process.cwd(), 'public/assets/aistudio/CHAABEN_RayenAlternance__1__dc58041d.pdf');
    if (fs.existsSync(primary)) return primary;
    const fallback = path.resolve(process.cwd(), 'public/Rayen_Chaaben_CV.pdf');
    return fallback;
  }

  @Get('api/download-cv')
  @ApiOperation({ summary: 'Download Rayen Chaaben CV' })
  downloadCv(@Res() res: Response) {
    const filePath = this.getCvPath();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="Rayen_Chaaben_CV.pdf"');
    res.sendFile(filePath);
  }

  @Get(['CV.pdf', 'Rayen_Chaaben_CV.pdf'])
  @ApiOperation({ summary: 'View Rayen Chaaben CV inline' })
  viewCv(@Res() res: Response) {
    const filePath = this.getCvPath();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="Rayen_Chaaben_CV.pdf"');
    res.sendFile(filePath);
  }
}

