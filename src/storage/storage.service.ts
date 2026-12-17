import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import * as fs from 'fs/promises';
import { extname, join } from 'path';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly s3Client: S3Client | null;
  private readonly bucketName: string;
  private readonly publicUrl: string;
  private readonly appUrl: string;

  constructor(private readonly configService: ConfigService) {
    const endpoint = this.configService.get<string>('R2_ENDPOINT', '').trim();
    const accessKeyId = this.configService
      .get<string>('R2_ACCESS_KEY_ID', '')
      .trim();
    const secretAccessKey = this.configService
      .get<string>('R2_SECRET_ACCESS_KEY', '')
      .trim();

    this.bucketName = this.configService
      .get<string>('R2_BUCKET_NAME', '')
      .trim();
    this.publicUrl = this.configService
      .get<string>('R2_PUBLIC_URL', '')
      .trim()
      .replace(/\/+$/, '');
    this.appUrl = this.configService
      .get<string>('APP_URL', 'http://localhost:3000')
      .trim()
      .replace(/\/+$/, '');

    if (endpoint && accessKeyId && secretAccessKey && this.bucketName) {
      this.s3Client = new S3Client({
        region: 'auto',
        endpoint: endpoint.replace(/\/+$/, ''),
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
    } else {
      this.s3Client = null;
    }
  }

  isR2Enabled(): boolean {
    return this.s3Client !== null;
  }

  private buildFileKey(originalName: string): string {
    const ext = extname(originalName || '').toLowerCase() || '.jpg';
    const baseName = (originalName || 'cover')
      .replace(new RegExp(`${ext.replace('.', '\\.')}$`, 'i'), '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .toLowerCase();

    return `covers/${baseName || 'cover'}_${Date.now()}${ext}`;
  }

  async uploadCover(file: Express.Multer.File): Promise<string> {
    const key = this.buildFileKey(file.originalname);

    if (this.s3Client) {
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype || 'application/octet-stream',
        }),
      );

      return this.publicUrl ? `${this.publicUrl}/${key}` : key;
    }

    // Fallback para disco local quando R2 não está configurado (dev local)
    const dirPath = join(process.cwd(), 'uploads', 'covers');
    await fs.mkdir(dirPath, { recursive: true });
    const fullPath = join(process.cwd(), 'uploads', key);
    await fs.writeFile(fullPath, file.buffer);
    return key;
  }

  async deleteCover(coverPathOrUrl: string): Promise<void> {
    if (!coverPathOrUrl) return;

    const key = this.extractObjectKey(coverPathOrUrl);
    if (!key) return;

    if (this.s3Client) {
      try {
        await this.s3Client.send(
          new DeleteObjectCommand({
            Bucket: this.bucketName,
            Key: key,
          }),
        );
      } catch (err) {
        this.logger.warn(`Failed to delete R2 object "${key}": ${err}`);
      }
      return;
    }

    try {
      const fullPath = join(process.cwd(), 'uploads', key);
      await fs.unlink(fullPath);
    } catch {
      // Arquivo pode já não existir no disco local
    }
  }

  resolveCoverUrl(cover?: string | null): string | null {
    if (!cover) return cover ?? null;

    if (cover.startsWith('http://') || cover.startsWith('https://')) {
      return cover;
    }

    const cleanKey = cover.replace(/^\/+/, '');
    if (this.publicUrl) {
      return `${this.publicUrl}/${cleanKey}`;
    }

    return `${this.appUrl}/storage/${cleanKey}`;
  }

  private extractObjectKey(coverPathOrUrl: string): string | null {
    const trimmed = coverPathOrUrl.trim();
    if (!trimmed) return null;

    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      if (this.publicUrl && trimmed.startsWith(`${this.publicUrl}/`)) {
        return trimmed.slice(this.publicUrl.length + 1);
      }
      try {
        const parsed = new URL(trimmed);
        return parsed.pathname.replace(/^\/+/, '').replace(/^storage\//, '');
      } catch {
        return null;
      }
    }

    return trimmed.replace(/^\/+/, '');
  }
}
