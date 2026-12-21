<?php
class AulaRepository {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    public function getAll($idpiano = null) {
        if ($idpiano !== null) {
            $stmt = $this->db->prepare('SELECT a.idaula, a.nome, a.idpiano, p.nome AS nomePiano, a.capienza, a.stato
                                        FROM aula a
                                        JOIN piano p ON a.idpiano = p.idpiano
                                        WHERE a.idpiano = ?
                                        ORDER BY a.nome ASC');
            $stmt->bind_param("i", $idpiano);
        } else {
            $stmt = $this->db->prepare('SELECT a.idaula, a.nome, a.idpiano, p.nome AS nomePiano, a.capienza, a.stato
                                        FROM aula a
                                        JOIN piano p ON a.idpiano = p.idpiano
                                        ORDER BY p.numero ASC, a.nome ASC');
        }
        $stmt->execute();
        return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    }

    public function getById($id) {
        $stmt = $this->db->prepare('SELECT a.idaula, a.nome, a.idpiano, p.nome AS nomePiano, a.capienza, a.stato
                                    FROM aula a
                                    JOIN piano p ON a.idpiano = p.idpiano
                                    WHERE a.idaula = ?');
        $stmt->bind_param('i', $id);
        $stmt->execute();
        return $stmt->get_result()->fetch_assoc();
    }

    public function create($data) {
        $stmt = $this->db->prepare('INSERT INTO aula (nome, idpiano, capienza, stato) VALUES (?, ?, ?, ?)');
        $stmt->bind_param('siis', $data['nome'], $data['idpiano'], $data['capienza'], $data['stato']);
        $stmt->execute();
        $id = $this->db->insert_id;
        $stmt->close();
        return $id;
    }

    public function update($id, $data) {
        $stmt = $this->db->prepare('UPDATE aula SET nome = ?, idpiano = ?, capienza = ?, stato = ? WHERE idaula = ?');
        $stmt->bind_param('siisi', $data['nome'], $data['idpiano'], $data['capienza'], $data['stato'], $id);
        $stmt->execute();
        return true;
    }

    public function delete($id) {
        $stmt = $this->db->prepare('DELETE FROM aula WHERE idaula = ?');
        $stmt->bind_param('i', $id);
        $stmt->execute();
        return $stmt->affected_rows > 0;
    }
}
