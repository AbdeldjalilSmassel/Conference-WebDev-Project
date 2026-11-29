FROM php:8.3-apache

# Install system dependencies and PHP extensions required by the project
# - pdo_mysql: PDO MySQL driver (Section 3.9)
# - fileinfo: Server-side MIME type verification for uploaded PDFs/images (Section 3.9)
RUN apt-get update && apt-get install -y --no-install-recommends \
        libpng-dev \
        libjpeg-dev \
        libfreetype6-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) pdo pdo_mysql gd fileinfo \
    && a2enmod rewrite \
    && rm -rf /var/lib/apt/lists/*

# Custom PHP configuration (upload limits, error display for dev)
COPY docker/php/php.ini /usr/local/etc/php/conf.d/custom.ini

# Custom Apache VirtualHost (serves /frontend at / and /backend/api at /api)
COPY docker/apache/000-default.conf /etc/apache2/sites-available/000-default.conf

WORKDIR /var/www/html

# Copy project files
COPY . /var/www/html

# Ensure uploads directory is writable by Apache (www-data)
RUN mkdir -p /var/www/html/backend/uploads/certificates \
    && chown -R www-data:www-data /var/www/html/backend/uploads \
    && chmod -R 775 /var/www/html/backend/uploads

EXPOSE 80
