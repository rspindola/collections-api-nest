import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Book } from '../entities/book.entity';

@Injectable()
export class BooksRepository {
  constructor(
    @InjectRepository(Book)
    private readonly repo: Repository<Book>,
  ) {}

  async getAll(): Promise<Book[]> {
    return this.repo.find();
  }

  async findPaginatedWithUserStatus(
    userId: string,
    page: number,
    limit: number,
    filters: {
      search?: string;
      collection_id?: string;
      category_id?: string;
      hasRead?: boolean;
      haveBought?: boolean;
    } = {},
  ): Promise<[Book[], number]> {
    const qb = this.repo.createQueryBuilder('book');

    qb.leftJoinAndSelect(
      'book.userBooks',
      'userBook',
      'userBook.userId = :userId',
      { userId },
    );

    if (filters.collection_id) {
      qb.andWhere('book.collectionId = :collectionId', {
        collectionId: filters.collection_id,
      });
    }

    if (filters.search) {
      qb.andWhere('(book.name LIKE :search OR book.description LIKE :search)', {
        search: `%${filters.search}%`,
      });
    }

    if (filters.category_id) {
      qb.innerJoin('book.collection', 'col', 'col.categoryId = :categoryId', {
        categoryId: filters.category_id,
      });
    }

    if (filters.hasRead !== undefined) {
      qb.andWhere(
        filters.hasRead
          ? 'userBook.hasRead = :hasRead'
          : '(userBook.hasRead = false OR userBook.hasRead IS NULL)',
        { hasRead: filters.hasRead },
      );
    }

    if (filters.haveBought !== undefined) {
      qb.andWhere(
        filters.haveBought
          ? 'userBook.haveBought = :haveBought'
          : '(userBook.haveBought = false OR userBook.haveBought IS NULL)',
        { haveBought: filters.haveBought },
      );
    }

    qb.orderBy('book.createdAt', 'ASC')
      .addOrderBy('book.name', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    return qb.getManyAndCount();
  }

  async getById(id: string): Promise<Book> {
    const book = await this.repo.findOne({ where: { id } });
    if (!book) {
      throw new NotFoundException(`Book with ID ${id} not found`);
    }
    return book;
  }

  async getByIdWithUserStatus(id: string, userId: string): Promise<Book> {
    const qb = this.repo.createQueryBuilder('book');

    qb.leftJoinAndSelect(
      'book.userBooks',
      'userBook',
      'userBook.userId = :userId',
      { userId },
    ).where('book.id = :id', { id });

    const book = await qb.getOne();
    if (!book) {
      throw new NotFoundException(`Book with ID ${id} not found`);
    }
    return book;
  }

  async store(data: Partial<Book>): Promise<Book> {
    const book = this.repo.create(data);
    return this.repo.save(book);
  }

  async update(id: string, data: Partial<Book>): Promise<Book> {
    await this.repo.update(id, data);
    return this.getById(id);
  }

  async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }
}
