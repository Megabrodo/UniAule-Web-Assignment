<?php
class AulaController {
    private $repository;

    public function __construct(AulaRepository $repository) {
        $this->repository = $repository;
    }

    private function authorized() {
        if (!isset($_SESSION['utente']) || $_SESSION['utente']['ruolo'] !== 'amministrazione') {
            ResponseHelper::error("Accesso consentito solo agli amministratori", 403);
            return false;
        }
        return true;
    }

    public function index() {
        $idpiano = isset($_GET['idpiano']) && ctype_digit($_GET['idpiano']) ? (int)$_GET['idpiano'] : null;
        ResponseHelper::json($this->repository->getAll($idpiano));
    }

    public function show($id) {
        $aula = $this->repository->getById($id);
        if (!$aula) {
            ResponseHelper::error('Aula non trovata', 404);
            return;
        }
        ResponseHelper::json($aula);
    }

    public function store() {
        if (!$this->authorized())
            return;

        $data = json_decode(file_get_contents('php://input'), true);
        $nome = trim($data['nome'] ?? '');
        $idpiano = (int)($data['idpiano'] ?? 0);
        $capienza = (int)($data['capienza'] ?? 0);
        $stato = $data['stato'] ?? 'usabile';
        if ($nome === '' || $idpiano < 1 || $capienza < 1) {
            ResponseHelper::error('Nome, piano o capienza impossibili', 400);
            return;
        }
        if (!in_array($stato, ['usabile', 'manutenzione'], true)) {
            ResponseHelper::error('Stato non valido', 400);
            return;
        }

        $id = $this->repository->create([
            'nome' => $nome,
            'idpiano' => $idpiano,
            'capienza' => $capienza,
            'stato' => $stato
        ]);
        ResponseHelper::json($this->repository->getById($id), 201);
    }

    public function update($id) {
        if (!$this->authorized())
            return;

        $aulaEsistente = $this->repository->getById($id);
        if (!$aulaEsistente) {
            ResponseHelper::error('Aula non trovata', 404);
            return;
        }

        $data = json_decode(file_get_contents('php:://input'), true);
        $nome = isset($data['nome']) ? trim($data['nome']) : $aulaEsistente['nome'];
        $idpiano = isset($data['idpiano']) ? (int)$data['idpiano'] : (int)$aulaEsistente['idpiano'];
        $capienza = isset($data['capienza']) ? (int)$data['capienza'] : (int)$aulaEsistente['capienza'];
        $stato = $data['stato'] ?? $aulaEsistente['stato'];
        if ($nome === '' || $idpiano < 1 || $capienza < 1 || !in_array($stato, ['usabile', 'manutenzione'], true)) {
            ResponseHelper::error("Dati di aggiornamento non validi", 400);
            return;
        }

        $this->repository->update($id, [
            'nome' => $nome,
            'idpiano' => $idpiano,
            'capienza' => $capienza,
            'stato' => $stato
        ]);
        ResponseHelper::json($this->repository->getById($id));
    }

    public function destroy($id) {
        if (!$this->authorized())
            return;

        if (!$this->repository->delete($id)) {
            ResponseHelper::error("Aula non trovata", 404);
            return;
        }
        ResponseHelper::json(['messaggio' => 'Aula eliminata correttamente']);
    }
}
