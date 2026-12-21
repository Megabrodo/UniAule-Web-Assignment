<?php
class AuthController {
    private $repository;

    public function __construct(UtenteRepository $repository) {
        $this->repository = $repository;
    }

    public function register() {
        $data = json_decode(file_get_contents("php://input"), true);
        $email = trim($data['email'] ?? '');
        $password = $data['password'] ?? '';
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            ResponseHelper::error("Email non valida", 400);
            return;
        }
        if (strlen($password) < 8) {
            ResponseHelper::error("La password deve contenere almeno 8 caratteri", 400);
            return;
        }

        $hash = password_hash($password, PASSWORD_DEFAULT);
        $id = $this->repository->create([
            'email' => $email,
            'password' => $hash,
            'ruolo' => 'studente'
        ]);

        $_SESSION['utente'] = [
            'idutente' => $id,
            'email' => $email,
            'ruolo' => 'studente'
        ];
        ResponseHelper::json($_SESSION['utente'], 201);
    }

    public function login() {
        $data = json_decode(file_get_contents("php://input"), true);
        $email = trim($data['email'] ?? '');
        $password = $data['password'] ?? '';
        if ($email === '' || $password === '') {
            ResponseHelper::error("Inserisci mail e password", 400);
            return;
        }
        
        $user = $this->repository->getByEmail($email);
        if (!$user || !password_verify($password, $user['password'])) {
            ResponseHelper::error("Credenziali non valide", 401);
            return;
        }

        $_SESSION['utente'] = [
            'idutente' => (int)$user['idutente'],
            'email' => $user['email'],
            'ruolo' => $user['ruolo']
        ];
        ResponseHelper::json($_SESSION['utente']);
    }

    public function session() {
        if (!isset($_SESSION['utente'])) {
            ResponseHelper::json(['autenticato' => false]);
            return;
        }
        ResponseHelper::json([
            'autenticato' => true,
            'utente' => $_SESSION['utente']
        ]);
    }

    public function logout() {
        $_SESSION = [];
        session_destroy();
        ResponseHelper::json(['messaggio' => 'Logout eseguito con successo']);
    }
}
