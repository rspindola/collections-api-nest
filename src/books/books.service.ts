import { Injectable } from '@nestjs/common';
import { BooksRepository } from './repositories/books.repository';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { Book } from './entities/book.entity';
import { BookFilterDto } from './dto/book-filter.dto';
import { PaginatedResult } from '../common/interfaces/paginated-result.interface';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class BooksService {
  constructor(
    private readonly booksRepository: BooksRepository,
    private readonly storageService: StorageService,
  ) {}

  private formatBookCover(book: Book): Book {
    if (book && book.cover) {
      book.cover = this.storageService.resolveCoverUrl(book.cover);
    }
    return book;
  }

  private formatBook(book: Book): any {
    if (!book) return book;
    const formatted = this.formatBookCover(book);
    const userBook =
      book.userBooks && book.userBooks.length > 0 ? book.userBooks[0] : null;
    const userStatus = userBook
      ? { hasRead: userBook.hasRead, haveBought: userBook.haveBought }
      : { hasRead: false, haveBought: false };

    const { userBooks: _, ...rest } = formatted as any;
    return {
      ...rest,
      userStatus,
    };
  }

  async getAll(
    userId: string,
    filter: BookFilterDto = {},
  ): Promise<PaginatedResult<any>> {
    const page = filter.page || 1;
    const limit = filter.limit || 15;
    const [data, total] =
      await this.booksRepository.findPaginatedWithUserStatus(
        userId,
        page,
        limit,
        {
          search: filter.search,
          collection_id: filter.collection_id,
          category_id: filter.category_id,
          hasRead: filter.hasRead,
          haveBought: filter.haveBought,
        },
      );

    return {
      data: data.map((book) => this.formatBook(book)),
      meta: {
        total,
        page,
        limit,
        lastPage: Math.ceil(total / limit),
      },
    };
  }

  async getById(id: string, userId: string): Promise<any> {
    const book = await this.booksRepository.getByIdWithUserStatus(id, userId);
    return this.formatBook(book);
  }

  async store(
    dto: CreateBookDto,
    coverFile?: Express.Multer.File,
  ): Promise<any> {
    const { collection_id, publishedAt, ...rest } = dto;
    const coverPath = coverFile
      ? await this.storageService.uploadCover(coverFile)
      : null;
    const publishedAtDate = publishedAt ? new Date(publishedAt) : null;

    const book = await this.booksRepository.store({
      ...rest,
      collectionId: collection_id,
      cover: coverPath,
      publishedAt: publishedAtDate,
    });

    return this.formatBook(book);
  }

  async update(
    id: string,
    dto: UpdateBookDto,
    newCoverFile?: Express.Multer.File,
  ): Promise<any> {
    const book = await this.booksRepository.getById(id);
    const { collection_id, publishedAt, ...rest } = dto;

    const updateData: any = { ...rest };
    if (collection_id !== undefined) {
      updateData.collectionId = collection_id;
    }

    if (publishedAt !== undefined) {
      updateData.publishedAt = publishedAt ? new Date(publishedAt) : null;
    }

    if (newCoverFile) {
      if (book.cover) {
        await this.storageService.deleteCover(book.cover);
      }
      updateData.cover = await this.storageService.uploadCover(newCoverFile);
    }

    const updatedBook = await this.booksRepository.update(id, updateData);
    return this.formatBook(updatedBook);
  }

  async delete(id: string): Promise<any> {
    const book = await this.booksRepository.getById(id);
    if (book.cover) {
      await this.storageService.deleteCover(book.cover);
    }
    await this.booksRepository.delete(id);
    return this.formatBook(book);
  }
}
