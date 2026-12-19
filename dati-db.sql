USE `uni_aule`;

INSERT INTO `piano` (`numero`, `nome`, `mappa`) VALUES
    (0, 'Piano Terra', 'img/mappe/piano_terra.svg'),
    (1, 'Piano Primo', 'img/mappe/piano_primo.svg'),
    (2, 'Piano Secondo', 'img/mappe/piano_secondo.svg');

INSERT INTO `utente` (`email`, `password`, `ruolo`) VALUES
    ('mario.rossi@studio.unibo.it', '$hashpasswordwowzers1234', 'studente'),
    ('alex.verdi@studio.unibo.it', '$hashpasswordwowzers1234', 'professore'),
    ('admin.amministazione@studio.unibo.it', '$hashpasswordwowzers1234', 'amministrazione');

INSERT INTO `aula` (`nome`, `idpiano`, `capienza`, `stato`) VALUES
    ('Aula 001', 1, 50, 'usabile'),
    ('Aula 002', 1, 30, 'manutenzione'),
    ('Aula 101', 2, 90, 'usabile'),
    ('Aula 102', 2, 100, 'usabile'),
    ('Aula 201', 3, 70, 'usabile');

INSERT INTO `fascia_oraria` (`ora_inizio`, `ora_fine`, `descrizione`) VALUES
    ('09:00:00', '10:00:00', '9:00-10:00'),
    ('10:00:00', '11:00:00', '10:00-11:00'),
    ('11:00:00', '12:00:00', '11:00-12:00'),
    ('12:00:00', '13:00:00', '12:00-13:00'),
    ('13:00:00', '14:00:00', '13:00-14:00'),
    ('14:00:00', '15:00:00', '14:00-15:00'),
    ('15:00:00', '16:00:00', '15:00-16:00'),
    ('16:00:00', '17:00:00', '16:00-17:00'),
    ('17:00:00', '18:00:00', '17:00-18:00'),
    ('18:00:00', '19:00:00', '18:00-19:00');

INSERT INTO `prenotazione` (`idaula`, `idutente`, `idfascia`, `data_prenotazione`) VALUES
    (1, 2, 1, CURDATE()),
    (1, 2, 2, CURDATE()),
    (4, 3, 3, CURDATE());