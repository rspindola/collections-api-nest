import { ConfigService } from '@nestjs/config';
import { StorageService } from './storage.service';
import { S3Client } from '@aws-sdk/client-s3';
import * as fs from 'fs/promises';

const mockSend = jest.fn().mockResolvedValue({});

jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({
    send: mockSend,
  })),
  PutObjectCommand: jest.fn().mockImplementation((input) => ({ input })),
  DeleteObjectCommand: jest.fn().mockImplementation((input) => ({ input })),
}));

jest.mock('fs/promises', () => ({
  mkdir: jest.fn().mockResolvedValue(undefined),
  writeFile: jest.fn().mockResolvedValue(undefined),
  unlink: jest.fn().mockResolvedValue(undefined),
}));

describe('StorageService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const createService = (env: Record<string, string>) => {
    const configService = {
      get: jest.fn((key: string, defaultValue = '') => env[key] ?? defaultValue),
    } as unknown as ConfigService;
    return new StorageService(configService);
  };

  describe('with R2 configured', () => {
    const r2Env = {
      R2_ENDPOINT: 'https://account.r2.cloudflarestorage.com/',
      R2_ACCESS_KEY_ID: 'key',
      R2_SECRET_ACCESS_KEY: 'secret',
      R2_BUCKET_NAME: 'collections-hq',
      R2_PUBLIC_URL: 'https://pub-123.r2.dev/',
      APP_URL: 'https://api.example.com/',
    };

    it('should enable R2 and upload cover to S3Client', async () => {
      const service = createService(r2Env);
      expect(service.isR2Enabled()).toBe(true);
      expect(S3Client).toHaveBeenCalled();

      const file = {
        originalname: 'The Boys #1.jpeg',
        mimetype: 'image/jpeg',
        buffer: Buffer.from('binary'),
      } as Express.Multer.File;

      const url = await service.uploadCover(file);

      expect(mockSend).toHaveBeenCalledTimes(1);
      expect(url).toMatch(/^https:\/\/pub-123\.r2\.dev\/covers\/the_boys_1_\d+\.jpeg$/);
    });

    it('should delete cover from R2 using full public URL', async () => {
      const service = createService(r2Env);
      await service.deleteCover('https://pub-123.r2.dev/covers/old.jpg');
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it('should resolve relative cover key with R2_PUBLIC_URL without double slash', () => {
      const service = createService(r2Env);
      expect(service.resolveCoverUrl('covers/x.jpg')).toBe(
        'https://pub-123.r2.dev/covers/x.jpg',
      );
      expect(service.resolveCoverUrl('https://cdn.example.com/a.jpg')).toBe(
        'https://cdn.example.com/a.jpg',
      );
      expect(service.resolveCoverUrl(null)).toBeNull();
    });
  });

  describe('without R2 configured (local fallback)', () => {
    const localEnv = {
      APP_URL: 'https://api.example.com/',
    };

    it('should fallback to local disk upload and delete', async () => {
      const service = createService(localEnv);
      expect(service.isR2Enabled()).toBe(false);

      const file = {
        originalname: 'capa.png',
        mimetype: 'image/png',
        buffer: Buffer.from('img'),
      } as Express.Multer.File;

      const key = await service.uploadCover(file);
      expect(fs.mkdir).toHaveBeenCalled();
      expect(fs.writeFile).toHaveBeenCalled();
      expect(key).toMatch(/^covers\/capa_\d+\.png$/);

      await service.deleteCover(key);
      expect(fs.unlink).toHaveBeenCalled();
    });

    it('should normalize trailing slash on APP_URL to prevent //storage', () => {
      const service = createService(localEnv);
      expect(service.resolveCoverUrl('covers/the_boys.jpeg')).toBe(
        'https://api.example.com/storage/covers/the_boys.jpeg',
      );
    });
  });
});
