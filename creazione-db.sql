CREATE DATABASE IF NOT EXISTS `uni_aule` DEFAULT CHARACTER SET utf8mb4 ;
USE `uni_aule` ;

CREATE TABLE IF NOT EXISTS `uni_aule`.`piano` (
    `idpiano` INT NOT NULL AUTO_INCREMENT,
    `numero` INT NOT NULL UNIQUE,
    `nome` VARCHAR(45) NOT NULL,
    `mappa` VARCHAR(255) NOT NULL,
    PRIMARY KEY (`idpiano`))
ENGINE = InnoDB;


CREATE TABLE IF NOT EXISTS `uni_aule`.`utente` (
    `idutente` INT NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(100) NOT NULL UNIQUE,
    `password` VARCHAR(255) NOT NULL,
    `ruolo` ENUM('studente', 'professore', 'amministrazione') NOT NULL DEFAULT 'studente',
    PRIMARY KEY (`idutente`))
ENGINE = InnoDB;


CREATE TABLE IF NOT EXISTS `uni_aule`.`aula` (
    `idaula` INT NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(50) NOT NULL UNIQUE,
    `idpiano` INT NOT NULL,
    `capienza` INT NOT NULL DEFAULT 0,
    `stato` ENUM('usabile', 'manutenzione') NOT NULL DEFAULT 'usabile',
    FOREIGN KEY (`idpiano`) REFERENCES `uni_aule`.`piano`(`idpiano`) ON DELETE CASCADE,
    PRIMARY KEY (`idaula`))
ENGINE = InnoDB;


CREATE TABLE IF NOT EXISTS `uni_aule`.`fascia_oraria` (
    `idfascia` INT NOT NULL AUTO_INCREMENT,
    `ora_inizio` TIME NOT NULL,
    `ora_fine` TIME NOT NULL,
    `descrizione` VARCHAR(20) NOT NULL UNIQUE,
    PRIMARY KEY (`idfascia`))
ENGINE = InnoDB;


CREATE TABLE IF NOT EXISTS `uni_aule`.`prenotazione` (
    `idprenotazione` INT NOT NULL AUTO_INCREMENT,
    `idaula` INT NOT NULL,
    `idutente` INT NOT NULL,
    `idfascia` INT NOT NULL,
    `data_prenotazione` DATE NOT NULL,
    FOREIGN KEY (`idaula`) REFERENCES `uni_aule`.`aula` (`idaula`) ON DELETE CASCADE,
    FOREIGN KEY (`idutente`) REFERENCES `uni_aule`.`utente` (`idutente`) ON DELETE CASCADE,
    FOREIGN KEY (`idfascia`) REFERENCES `uni_aule`.`fascia_oraria` (`idfascia`) ON DELETE CASCADE,
    UNIQUE KEY `vincolo_prenotazione` (`idaula`, `data_prenotazione`, `idfascia`),
    PRIMARY KEY (`idprenotazione`))
ENGINE = InnoDB;