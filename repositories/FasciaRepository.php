<?php
class FasciaRepository {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    public function getAll() {
        $stmt = $this->db->prepare('SELECT idfascia, ora_inizio, ora_fine, descrizione FROM fascia_oraria ORDER BY ora_inizio ASC');
        $stmt->execute();
        return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    }
}
