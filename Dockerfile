FROM php:8.3-apache

# pdo, pdo_sqlite, and fileinfo are built into php:8.3-apache
RUN a2enmod rewrite

# Custom PHP configuration (upload limits, log errors cleanly without corrupting JSON)
COPY docker/php/php.ini /usr/local/etc/php/conf.d/custom.ini

# Custom Apache VirtualHost (serves /frontend at / and /backend at /backend)
COPY docker/apache/000-default.conf /etc/apache2/sites-available/000-default.conf

WORKDIR /var/www/html

# Copy project files
COPY . /var/www/html

# Ensure backend and uploads directories are writable by Apache (www-data)
RUN mkdir -p /var/www/html/backend/uploads/certificates \
        /var/www/html/backend/uploads/speakers \
        /var/www/html/backend/uploads/team \
    && chown -R www-data:www-data /var/www/html/backend \
    && chmod -R 775 /var/www/html/backend

EXPOSE 80

CMD ["sh", "-c", "chmod -f 666 /var/www/html/backend/database.sqlite 2>/dev/null || true; exec apache2-foreground"]
