CREATE TABLE IF NOT EXISTS `admin_records` (
	id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	collection_name VARCHAR(64) NOT NULL,
	owner_admin_email VARCHAR(254) NULL,
	payload JSON NOT NULL,
	created_at DATETIME(3) NOT NULL,
	updated_at DATETIME(3) NOT NULL,
	PRIMARY KEY (id),
	KEY idx_admin_records_collection_created (collection_name, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `firebase_sync_outbox` (
	id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
	collection_name VARCHAR(64) NOT NULL,
	document_id VARCHAR(128) NOT NULL,
	operation ENUM('upsert', 'delete') NOT NULL,
	payload JSON NULL,
	attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
	next_attempt_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	locked_until DATETIME(3) NULL,
	last_error TEXT NULL,
	created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	processed_at DATETIME(3) NULL,
	PRIMARY KEY (id),
	KEY idx_firebase_sync_pending (processed_at, next_attempt_at, locked_until, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `firebase_sync_state` (
	state_key VARCHAR(100) NOT NULL,
	created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	PRIMARY KEY (state_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_users` (
	id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	name VARCHAR(120) NOT NULL,
	email VARCHAR(254) NOT NULL,
	password_hash VARCHAR(255) NOT NULL,
	role VARCHAR(32) NOT NULL DEFAULT 'admin',
	created_at DATETIME(3) NOT NULL,
	updated_at DATETIME(3) NOT NULL,
	PRIMARY KEY (id),
	UNIQUE KEY uq_admin_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `todos` (
	id INT UNSIGNED NOT NULL AUTO_INCREMENT,
	user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	task VARCHAR(500) NOT NULL,
	is_completed TINYINT(1) NOT NULL DEFAULT 0,
	created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	PRIMARY KEY (id),
	KEY idx_todos_user_id_id (user_id, id),
	CONSTRAINT fk_todos_admin_user FOREIGN KEY (user_id) REFERENCES `admin_users` (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `flowers` (
	id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	owner_admin_email VARCHAR(254) NULL,
	name VARCHAR(255) NULL,
	category VARCHAR(120) NULL,
	price DECIMAL(14,2) NULL,
	stock DECIMAL(12,3) NULL,
	status VARCHAR(32) NULL,
	description TEXT NULL,
	payload JSON NOT NULL,
	created_at DATETIME(3) NOT NULL,
	updated_at DATETIME(3) NOT NULL,
	PRIMARY KEY (id),
	KEY idx_flowers_category (category),
	KEY idx_flowers_status (status),
	KEY idx_flowers_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `birds` (
	id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	owner_admin_email VARCHAR(254) NULL,
	name VARCHAR(255) NULL,
	species VARCHAR(180) NULL,
	category VARCHAR(120) NULL,
	price DECIMAL(14,2) NULL,
	stock DECIMAL(12,3) NULL,
	status VARCHAR(32) NULL,
	description TEXT NULL,
	payload JSON NOT NULL,
	created_at DATETIME(3) NOT NULL,
	updated_at DATETIME(3) NOT NULL,
	PRIMARY KEY (id),
	KEY idx_birds_category (category),
	KEY idx_birds_status (status),
	KEY idx_birds_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `fish` (
	id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	owner_admin_email VARCHAR(254) NULL,
	name VARCHAR(255) NULL,
	species VARCHAR(180) NULL,
	category VARCHAR(120) NULL,
	price DECIMAL(14,2) NULL,
	stock DECIMAL(12,3) NULL,
	status VARCHAR(32) NULL,
	description TEXT NULL,
	payload JSON NOT NULL,
	created_at DATETIME(3) NOT NULL,
	updated_at DATETIME(3) NOT NULL,
	PRIMARY KEY (id),
	KEY idx_fish_category (category),
	KEY idx_fish_status (status),
	KEY idx_fish_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `pets` (
	id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	owner_admin_email VARCHAR(254) NULL,
	name VARCHAR(255) NULL,
	species VARCHAR(180) NULL,
	category VARCHAR(120) NULL,
	price DECIMAL(14,2) NULL,
	stock DECIMAL(12,3) NULL,
	status VARCHAR(32) NULL,
	description TEXT NULL,
	payload JSON NOT NULL,
	created_at DATETIME(3) NOT NULL,
	updated_at DATETIME(3) NOT NULL,
	PRIMARY KEY (id),
	KEY idx_pets_category (category),
	KEY idx_pets_status (status),
	KEY idx_pets_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `supplies` (
	id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	owner_admin_email VARCHAR(254) NULL,
	name VARCHAR(255) NULL,
	category VARCHAR(120) NULL,
	price DECIMAL(14,2) NULL,
	stock DECIMAL(12,3) NULL,
	unit VARCHAR(80) NULL,
	status VARCHAR(32) NULL,
	description TEXT NULL,
	payload JSON NOT NULL,
	created_at DATETIME(3) NOT NULL,
	updated_at DATETIME(3) NOT NULL,
	PRIMARY KEY (id),
	KEY idx_supplies_category (category),
	KEY idx_supplies_status (status),
	KEY idx_supplies_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `inventory` (
	id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	owner_admin_email VARCHAR(254) NULL,
	name VARCHAR(255) NULL,
	sku VARCHAR(100) NULL,
	category VARCHAR(120) NULL,
	stock DECIMAL(12,3) NULL,
	unit VARCHAR(80) NULL,
	status VARCHAR(32) NULL,
	description TEXT NULL,
	payload JSON NOT NULL,
	created_at DATETIME(3) NOT NULL,
	updated_at DATETIME(3) NOT NULL,
	PRIMARY KEY (id),
	KEY idx_inventory_sku (sku),
	KEY idx_inventory_category (category),
	KEY idx_inventory_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
	id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	owner_admin_email VARCHAR(254) NULL,
	name VARCHAR(180) NULL,
	email VARCHAR(254) NULL,
	phone VARCHAR(40) NULL,
	role VARCHAR(80) NULL,
	status VARCHAR(32) NULL,
	description TEXT NULL,
	payload JSON NOT NULL,
	created_at DATETIME(3) NOT NULL,
	updated_at DATETIME(3) NOT NULL,
	PRIMARY KEY (id),
	KEY idx_users_email (email),
	KEY idx_users_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `community_posts` (
	id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	owner_admin_email VARCHAR(254) NULL,
	title VARCHAR(255) NULL,
	author VARCHAR(180) NULL,
	category VARCHAR(120) NULL,
	content LONGTEXT NULL,
	status VARCHAR(32) NULL,
	payload JSON NOT NULL,
	created_at DATETIME(3) NOT NULL,
	updated_at DATETIME(3) NOT NULL,
	PRIMARY KEY (id),
	KEY idx_community_posts_category (category),
	KEY idx_community_posts_status (status),
	KEY idx_community_posts_title (title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `market_locations` (
	id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	owner_admin_email VARCHAR(254) NULL,
	name VARCHAR(255) NULL,
	sector VARCHAR(120) NULL,
	category VARCHAR(120) NULL,
	latitude DECIMAL(10,7) NULL,
	longitude DECIMAL(10,7) NULL,
	description TEXT NULL,
	payload JSON NOT NULL,
	created_at DATETIME(3) NOT NULL,
	updated_at DATETIME(3) NOT NULL,
	PRIMARY KEY (id),
	KEY idx_market_locations_sector (sector),
	KEY idx_market_locations_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_profiles` (
	id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	owner_admin_email VARCHAR(254) NULL,
	name VARCHAR(120) NULL,
	email VARCHAR(254) NULL,
	payload JSON NOT NULL,
	created_at DATETIME(3) NOT NULL,
	updated_at DATETIME(3) NOT NULL,
	PRIMARY KEY (id),
	UNIQUE KEY uq_admin_profiles_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
