import { BadRequestException } from '@nestjs/common';
import { memoryStorage } from 'multer';

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

export const multerOptions = {
  storage: memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (
    _req: unknown,
    file: Express.Multer.File,
    cb: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      return cb(
        new BadRequestException(
          'Formato de imagem inválido. Envie JPEG, PNG ou WEBP.',
        ),
        false,
      );
    }
    cb(null, true);
  },
};
