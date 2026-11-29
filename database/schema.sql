-- Conference Website Initial Database Schema
-- Based on Section 4 (Suggested Data Model) of the Project Specification

CREATE DATABASE IF NOT EXISTS conference_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE conference_db;

-- 1. Organizers (Admin accounts & team presentation)
CREATE TABLE IF NOT EXISTS organisateurs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    mot_de_passe VARCHAR(255) NOT NULL,
    role VARCHAR(100) DEFAULT NULL,
    institution VARCHAR(150) DEFAULT NULL,
    photo VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. General Conference Information
CREATE TABLE IF NOT EXISTS conference_info (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titre VARCHAR(255) NOT NULL,
    theme VARCHAR(255) DEFAULT NULL,
    description TEXT,
    objectifs TEXT,
    public_cible TEXT,
    sujets TEXT,
    date_debut DATETIME NOT NULL,
    date_fin DATETIME NOT NULL,
    lieu VARCHAR(255) DEFAULT NULL,
    adresse VARCHAR(255) DEFAULT NULL,
    latitude DECIMAL(10, 8) DEFAULT NULL,
    longitude DECIMAL(11, 8) DEFAULT NULL,
    capacite_max INT DEFAULT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Speakers
CREATE TABLE IF NOT EXISTS intervenants (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(150) NOT NULL,
    photo VARCHAR(255) DEFAULT NULL,
    biographie TEXT,
    sujet_intervention VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. Conference Program / Sessions
CREATE TABLE IF NOT EXISTS programme (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titre VARCHAR(255) NOT NULL,
    jour DATE NOT NULL,
    heure_debut TIME NOT NULL,
    heure_fin TIME NOT NULL,
    salle VARCHAR(100) DEFAULT NULL,
    intervenant_id INT DEFAULT NULL,
    CONSTRAINT fk_programme_intervenant
        FOREIGN KEY (intervenant_id) REFERENCES intervenants(id)
        ON DELETE SET NULL
) ENGINE=InnoDB;

-- 5. Participant Registrations
CREATE TABLE IF NOT EXISTS inscriptions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    telephone VARCHAR(30) NOT NULL,
    organisation VARCHAR(150) NOT NULL,
    categorie ENUM('Student', 'Professional', 'Academic') NOT NULL,
    sessions_souhaitees TEXT,
    certificat_scolarite VARCHAR(255) DEFAULT NULL,
    statut ENUM('pending', 'confirmed', 'rejected', 'waitlist') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 6. Contact Messages (Optional / Bonus)
CREATE TABLE IF NOT EXISTS messages_contact (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL,
    sujet VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
