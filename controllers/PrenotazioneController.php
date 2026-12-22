<?php
class PrenotazioneController {
    private $repository;
    private $aulaRepository;

    public function __construct(PrenotazioneRepository $repository, AulaRepository $aulaRepository) {
        $this->repository = $repository;
        $this->aulaRepository = $aulaRepository;
    }

    private function authorized() {
        if (!isset($_SESSION['utente'])) {
            ResponseHelper::error("Effettuare il login", 401);
            return false;
        }
        if ($_SESSION['utente']['ruolo'] !== 'amministrazione' && $_SESSION['utente']['ruolo'] !== 'professore') {
            ResponseHelper::error("Azione consentita solo agli amministratori e ai professori", 403);
            return false;
        }
        return true;
    }

    public function index() {
        $date = $_GET['data'] ?? date('Y-m-d');
        $d = DateTime::createFromFormat('Y-m-d', $date);
        if (!$d || $d->format('Y-m-d') !== $date) {
            ResponseHelper::error("Formato data non valido", 400);
            return;
        }

        $idaula = isset($_GET['idaula']) && ctype_digit($_GET['idaula']) ? (int)$_GET['idaula'] : null;
        ResponseHelper::json($this->repository->getByDate($date, $idaula));
    }

    public function sync() {
        if (!$this->authorized())
            return;

        $data = json_decode(file_get_contents('php://input'), true);
        $idaula = (int)($data['idaula'] ?? 0);
        $dataPrenotazione = trim($data['data_prenotazione'] ?? '');
        $fasce = $data['fasce'] ?? null;
        if ($idaula < 1 || !is_array($fasce)) {
            ResponseHelper::error('Si richiede di specificare aula, data e fasce orarie da modificare', 400);
            return;
        }

        $d = DateTime::createFromFormat('Y-m-d', $dataPrenotazione);
        if (!$d || $d->format('Y-m-d') !== $dataPrenotazione) {
            ResponseHelper::error("Formato data non valido", 400);
            return;
        }

        $aula = $this->aulaRepository->getById($idaula);
        if (!$aula) {
            ResponseHelper::error("Aula non esistente", 404);
            return;
        }
        if ($aula['stato'] === 'manutenzione' && !empty($fasce)) {
            ResponseHelper::error("Aula in manutenzione, impossibile prenotare", 409);
            return;
        }

        $fasceVuote = array_values(array_unique(array_map('intval', $fasce)));
        foreach ($fasceVuote as $idfasceVuote) {
            if ($idfasceVuote < 1) {
                ResponseHelper::error("Id fascia oraria non valido", 400);
                return;
            }
        }

        $this->repository->createAndDestroy([
            'idaula' => $idaula,
            'idutente' => $_SESSION['utente']['idutente'],
            'data_prenotazione' => $dataPrenotazione,
            'fasce' => $fasceVuote
        ]);
        ResponseHelper::json(['messaggio' => 'Prenotazioni aggiornate con successo']);
    }

    public function destroy($id) {
        if (!$this->authorized())
            return;

        $prenotazione = $this->repository->getById($id);
        if (!$prenotazione) {
            ResponseHelper::error("Prenotazione inesistente", 404);
            return;
        }

        if ($_SESSION['utente']['ruolo'] === 'professore' && (int)$prenotazione['idutente'] !== $_SESSION['utente']['idutente']) {
            ResponseHelper::error("Cancellazione consentita solo alle proprie prenotazioni", 403);
            return;
        }

        $this->repository->delete($id);
        ResponseHelper::json(['messaggio' => 'Prenotazione eliminata correttamente']);
    }
}
