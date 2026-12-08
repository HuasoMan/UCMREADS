-- Solo se ejecuta al crear el volumen por primera vez: base aislada para las pruebas automáticas.
CREATE DATABASE IF NOT EXISTS ucmreads_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON ucmreads_test.* TO 'ucmreads'@'%';
FLUSH PRIVILEGES;
