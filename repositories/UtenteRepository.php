<?php
class UtenteRepository {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    public function getAll() {
        $stmt = $this->db->prepare('SELECT idutente, email, ruolo FROM utente ORDER BY ruolo, email');
        $stmt->execute();
        return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    }

    public function getById($id) {
        $stmt = $this->db->prepare('SELECT idutente, email, ruolo FROM utente WHERE idutente = ?');
        $stmt->bind_param('i', $id);
        $stmt->execute();
        return $stmt->get_result()->fetch_assoc();
    }

    public function getByEmail($email) {
        $stmt = $this->db->prepare('SELECT idutente, email, password, ruolo FROM utente WHERE email = ?');
        $stmt->bind_param('s', $email);
        $stmt->execute();
        return $stmt->get_result()->fetch_assoc();
    }

    public function create($data) {
        $stmt = $this->db->prepare('INSERT INTO utente (email, password, ruolo) VALUES (?, ?, ?)');
        $stmt->bind_param('sss', $data['email'], $data['password'], $data['ruolo']);
        $stmt->execute();
        $id = $this->db->insert_id;
        $stmt->close();
        return $id;
    }

    public function update($id, $ruolo) {
        $stmt = $this->db->prepare('UPDATE utente SET ruolo = ? WHERE idutente = ?');
        $stmt->bind_param('si', $ruolo, $id);
        $stmt->execute();
        return $stmt->affected_rows > 0;
    }

    public function delete($id) {
        $stmt = $this->db->prepare('DELETE FROM utente WHERE idutente = ?');
        $stmt->bind_param('i', $id);
        $stmt->execute();
        return $stmt->affected_rows > 0;
    }
}
