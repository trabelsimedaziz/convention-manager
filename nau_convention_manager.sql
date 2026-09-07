USE nau_convention_manager;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','user') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

USE nau_convention_manager;
SHOW TABLES;

SELECT * FROM users;

CREATE TABLE domains (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE conventions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  partner_type ENUM('company','university') NOT NULL,
  partner_name VARCHAR(200) NOT NULL,
  domain_id INT,
  city VARCHAR(100) NOT NULL,
  partner_goal ENUM('profit','association') NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  observation TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT 0,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE contacts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  convention_id INT NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  role_title VARCHAR(100),
  email VARCHAR(150),
  phone VARCHAR(30),
  FOREIGN KEY (convention_id) REFERENCES conventions(id) ON DELETE CASCADE
);

CREATE TABLE convention_usage (
  id INT AUTO_INCREMENT PRIMARY KEY,
  convention_id INT NOT NULL,
  user_id INT NOT NULL,
  user_role ENUM('student','teacher','admin') NOT NULL,
  location ENUM('sfax','other') NOT NULL DEFAULT 'other',
  accessed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (convention_id) REFERENCES conventions(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  convention_id INT NOT NULL,
  trigger_date DATE NOT NULL,
  sent_at DATETIME NULL,
  channel ENUM('email','in_app') NOT NULL DEFAULT 'in_app',
  FOREIGN KEY (convention_id) REFERENCES conventions(id) ON DELETE CASCADE
);

CREATE TABLE audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  action VARCHAR(100) NOT NULL,
  convention_id INT NULL,
  details TEXT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (convention_id) REFERENCES conventions(id) ON DELETE SET NULL
);

SHOW TABLES;

USE nau_convention_manager;

DESCRIBE contacts;

SELECT *
FROM convention_usage
ORDER BY id DESC
LIMIT 5;

CREATE TABLE convention_cities (
  convention_id INT NOT NULL,
  city VARCHAR(100) NOT NULL,

  PRIMARY KEY (convention_id, city),

  CONSTRAINT fk_convention_cities_convention
    FOREIGN KEY (convention_id)
    REFERENCES conventions(id)
    ON DELETE CASCADE
);