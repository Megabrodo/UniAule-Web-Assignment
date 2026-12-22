<?php
class PrenotazioneRepository {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    public function getByDate($dataPrenotazione, $idaula = null) {
        if ($idaula !== null) {
            $stmt = $this->db->prepare('SELECT p.idprenotazione, p.idaula, p.idutente, p.idfascia, p.data_prenotazione, f.ora_inizio, f.ora_fine, f.descrizione
                                        FROM prenotazione p
                                        JOIN fascia_oraria f ON p.idfascia = f.idfascia
                                        WHERE p.data_prenotazione = ? AND p.idaula = ?
                                        ORDER BY f.ora_inizio ASC');
            $stmt->bind_param("si", $dataPrenotazione, $idaula);
        } else {
            $stmt = $this->db->prepare('SELECT p.idprenotazione, p.idaula, p.idutente, p.idfascia, p.data_prenotazione, f.ora_inizio, f.ora_fine, f.descrizione
                                        FROM prenotazione p
                                        JOIN fascia_oraria f ON p.idfascia = f.idfascia
                                        WHERE p.data_prenotazione = ?
                                        ORDER BY f.ora_inizio ASC');
            $stmt->bind_param("s", $dataPrenotazione);
        }
        $stmt->execute();
        $res = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
        $stmt->close();
        return $res;
    }

    public function getById($id) {
        $stmt = $this->db->prepare('SELECT idprenotazione, idaula, idutente, idfascia, data_prenotazione
                                    FROM prenotazione
                                    WHERE idprenotazione = ?');
        $stmt->bind_param('i', $id);
        $stmt->execute();
        $res = $stmt->get_result()->fetch_assoc();
        $stmt->close();
        return $res;
    }

    public function createAndDestroy($data) {
        $this->db->begin_transaction();
        try {
            $stmtSelect = $this->db->prepare('SELECT idprenotazione, idfascia
                                              FROM prenotazione
                                              WHERE idaula = ? AND idutente = ? AND data_prenotazione = ?');
            $stmtSelect->bind_param('iis', $data['idaula'], $data['idutente'], $data['data_prenotazione']);
            $stmtSelect->execute();
            $selected = $stmtSelect->get_result()->fetch_all(MYSQLI_ASSOC);
            $stmtSelect->close();

            $fasceSelected = [];
            foreach ($selected as $row) {
                $fasceSelected[(int)$row['idfascia']] = (int)$row['idprenotazione'];
            }
            $stmtDelete = $this->db->prepare('DELETE FROM prenotazione WHERE idprenotazione = ?');
            foreach ($fasceSelected as $idfascia => $idprenotazione) {
                if (!in_array($idfascia, $data['fasce'], true)) {
                    $stmtDelete->bind_param('i', $idprenotazione);
                    $stmtDelete->execute();
                }
            }
            $stmtDelete->close();

            $stmtInsert = $this->db->prepare('INSERT INTO prenotazione (idaula, idutente, idfascia, data_prenotazione) VALUES (?, ?, ?, ?)');
            foreach ($data['fasce'] as $idfascia) {
                if (!isset($fasceSelected[$idfascia])) {
                    $stmtInsert->bind_param('iiis', $data['idaula'], $data['idutente'], $data['idfascia'], $data['data_prenotazione']);
                    $stmtInsert->execute();
                }
            }
            $stmtInsert->close();

            $this->db->commit();
            return true;
        } catch (Throwable $e) {
            $this->db->rollback();
            throw $e;
        }
    }

    public function delete($id) {
        $stmt = $this->db->prepare('DELETE FROM prenotazione WHERE idprenotazione = ?');
        $stmt->bind_param('i', $id);
        $stmt->execute();
        $affected = $stmt->affected_rows > 0;
        $stmt->close();
        return $affected;
    }
}