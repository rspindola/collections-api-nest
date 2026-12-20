-- ============================================================================
-- Migração segura de BIGINT AUTO_INCREMENT -> CHAR(36) UUID (phpMyAdmin / MySQL)
-- Preserva 100% dos registros e relacionamentos em:
--   users, categories, collections, books, user_books
-- ============================================================================

DROP PROCEDURE IF EXISTS drop_table_fks;

-- 1) Adiciona coluna temporária `new_id` (UUID) nas 5 tabelas
ALTER TABLE `users`       ADD COLUMN `new_id` CHAR(36) NULL;
ALTER TABLE `categories`  ADD COLUMN `new_id` CHAR(36) NULL;
ALTER TABLE `collections` ADD COLUMN `new_id` CHAR(36) NULL;
ALTER TABLE `books`       ADD COLUMN `new_id` CHAR(36) NULL;
ALTER TABLE `user_books`  ADD COLUMN `new_id` CHAR(36) NULL;

UPDATE `users`       SET `new_id` = UUID() WHERE `new_id` IS NULL;
UPDATE `categories`  SET `new_id` = UUID() WHERE `new_id` IS NULL;
UPDATE `collections` SET `new_id` = UUID() WHERE `new_id` IS NULL;
UPDATE `books`       SET `new_id` = UUID() WHERE `new_id` IS NULL;
UPDATE `user_books`  SET `new_id` = UUID() WHERE `new_id` IS NULL;

-- 2) Cria colunas temporárias de relacionamento em UUID e preenche via JOIN
ALTER TABLE `collections` ADD COLUMN `new_category_id`   CHAR(36) NULL;
ALTER TABLE `books`       ADD COLUMN `new_collection_id` CHAR(36) NULL;
ALTER TABLE `user_books`  ADD COLUMN `new_user_id`       CHAR(36) NULL,
                          ADD COLUMN `new_book_id`       CHAR(36) NULL;

UPDATE `collections` c
JOIN `categories` cat ON cat.`id` = c.`category_id`
SET c.`new_category_id` = cat.`new_id`;

UPDATE `books` b
JOIN `collections` c ON c.`id` = b.`collection_id`
SET b.`new_collection_id` = c.`new_id`;

UPDATE `user_books` ub
JOIN `users` u ON u.`id` = ub.`user_id`
JOIN `books` b ON b.`id` = ub.`book_id`
SET ub.`new_user_id` = u.`new_id`,
    ub.`new_book_id` = b.`new_id`;

-- 3) Substitui as colunas antigas pelas novas em UUID
ALTER TABLE `users`
  MODIFY COLUMN `id` BIGINT UNSIGNED NOT NULL,
  DROP PRIMARY KEY,
  DROP COLUMN `id`,
  CHANGE COLUMN `new_id` `id` CHAR(36) NOT NULL,
  ADD PRIMARY KEY (`id`);

ALTER TABLE `categories`
  MODIFY COLUMN `id` BIGINT UNSIGNED NOT NULL,
  DROP PRIMARY KEY,
  DROP COLUMN `id`,
  CHANGE COLUMN `new_id` `id` CHAR(36) NOT NULL,
  ADD PRIMARY KEY (`id`);

ALTER TABLE `collections`
  MODIFY COLUMN `id` BIGINT UNSIGNED NOT NULL,
  DROP PRIMARY KEY,
  DROP COLUMN `id`,
  DROP COLUMN `category_id`,
  CHANGE COLUMN `new_id` `id` CHAR(36) NOT NULL,
  CHANGE COLUMN `new_category_id` `category_id` CHAR(36) NOT NULL,
  ADD PRIMARY KEY (`id`),
  ADD INDEX `idx_collections_category_id` (`category_id`);

ALTER TABLE `books`
  MODIFY COLUMN `id` BIGINT UNSIGNED NOT NULL,
  DROP PRIMARY KEY,
  DROP COLUMN `id`,
  DROP COLUMN `collection_id`,
  CHANGE COLUMN `new_id` `id` CHAR(36) NOT NULL,
  CHANGE COLUMN `new_collection_id` `collection_id` CHAR(36) NOT NULL,
  ADD PRIMARY KEY (`id`),
  ADD INDEX `idx_books_collection_id` (`collection_id`);

ALTER TABLE `user_books`
  MODIFY COLUMN `id` BIGINT UNSIGNED NOT NULL,
  DROP PRIMARY KEY,
  DROP COLUMN `id`,
  DROP COLUMN `user_id`,
  DROP COLUMN `book_id`,
  CHANGE COLUMN `new_id` `id` CHAR(36) NOT NULL,
  CHANGE COLUMN `new_user_id` `user_id` CHAR(36) NOT NULL,
  CHANGE COLUMN `new_book_id` `book_id` CHAR(36) NOT NULL,
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_user_books_user_book` (`user_id`, `book_id`);

-- 4) Conferência final
SELECT 'users' AS tabela, COUNT(*) AS total FROM `users`
UNION ALL SELECT 'categories', COUNT(*) FROM `categories`
UNION ALL SELECT 'collections', COUNT(*) FROM `collections`
UNION ALL SELECT 'books', COUNT(*) FROM `books`
UNION ALL SELECT 'user_books', COUNT(*) FROM `user_books`;
