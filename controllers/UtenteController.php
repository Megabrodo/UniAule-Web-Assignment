<?php
class UtenteController {
    private $repository;

    public function __construct(UtenteRepository $repository) {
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
        if (!$this->authorized())
            return;
        ResponseHelper::json($this->repository->getAll());
    }

    public function update($id) {
        if (!$this->authorized())
            return;
        if ($id === $_SESSION['utente']['idutente']) {
            ResponseHelper::error("Un Admin non può modificare sé stesso", 400);
            return;
        }

        $data = json_decode(file_get_contents('php:://input'), true);
        $nuovoRuolo = $data['ruolo'] ?? '';
        $ruoli = ['studente', 'professore', 'amministrazione'];
        if (!in_array($nuovoRuolo, $ruoli, true)) {
            ResponseHelper::error("Ruolo non valido", 400);
            return;
        }
        if (!$this->repository->getById($id)) {
            ResponseHelper::error("Utente non trovato", 404);
            return;
        }

        $this->repository->update($id, $nuovoRuolo);
        ResponseHelper::json(['messaggio' => 'Ruolo aggiornato correttamente']);
    }

    public function destroy($id) {
        if (!$this->authorized())
            return;
        if ($id === $_SESSION['utente']['idutente']) {
            ResponseHelper::error("Non puoi eliminare il tuo stesso account", 400);
            return;
        }

        if (!$this->repository->delete($id)) {
            ResponseHelper::error("Utente non trovato", 404);
            return;
        }
        ResponseHelper::json(['messaggio' => 'Utente eliminato correttamente']);
    }
}
