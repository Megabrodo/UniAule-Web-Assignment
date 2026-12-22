<?php
ini_set('display_errors', '1');
ini_set('display_startup_errors', '1');
error_reporting(E_ALL);

session_start();
require_once __DIR__ . '/../helpers/ResponseHelper.php';
require_once __DIR__ . '/../repositories/PianoRepository.php';
require_once __DIR__ . '/../repositories/UtenteRepository.php';
require_once __DIR__ . '/../repositories/AulaRepository.php';
require_once __DIR__ . '/../repositories/FasciaRepository.php';
require_once __DIR__ . '/../repositories/PrenotazioneRepository.php';

require_once __DIR__ . '/../controllers/PianoController.php';
require_once __DIR__ . '/../controllers/UtenteController.php';
require_once __DIR__ . '/../controllers/AulaController.php';
require_once __DIR__ . '/../controllers/FasciaController.php';
require_once __DIR__ . '/../controllers/PrenotazioneController.php';
require_once __DIR__ . '/../controllers/AuthController.php';

try {
    require_once __DIR__ . '/../config/database.php';
    $method = $_SERVER['REQUEST_METHOD'];
    $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    $base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/');

    if (strpos($path, $base) !== 0) {
        ResponseHelper::error('Percorso non valido', 404);
        exit;
    }
    $resource = trim(substr($path, strlen($base)), '/');
    if ($resource === 'index.php') {
        $resource = '';
    }

    $extra = [
        'login' => 'POST',
        'logout' => 'POST',
        'registrazione' => 'POST',
        'sessione' => 'GET',
        'piani' => 'GET',
        'fasce' => 'GET'
    ];
    if (isset($extra[$resource])) {
        if ($method !== $extra[$resource]) {
            header('Allow: ' . $extra[$resource]);
            ResponseHelper::error('Metodo non consentito', 405);
            exit;
        }
        switch ($resource) {
            case 'login':
                (new AuthController(new UtenteRepository($db)))->login();
                break;
            case 'logout':
                (new AuthController(new UtenteRepository($db)))->logout();
                break;
            case 'registrazione':
                (new AuthController(new UtenteRepository($db)))->register();
                break;
            case 'sessione':
                (new AuthController(new UtenteRepository($db)))->session();
                break;
            case 'piani':
                (new PianoController(new PianoRepository($db)))->index();
                break;
            case 'fasce':
                (new FasciaController(new FasciaRepository($db)))->index();
                break;
        }
        exit;
    }

    if ($resource === 'aule' || preg_match('#^aule/([^/]+)$#', $resource, $matches)) {
        $controller = new AulaController(new AulaRepository($db));
        $id = null;
        if ($resource !== 'aule') {
            if (!ctype_digit($matches[1]) || (int)$matches[1] < 1) {
                ResponseHelper::error('ID aula non valido', 400);
                exit;
            }
            $id = (int)$matches[1];
        }
        if ($id === null) {
            if ($method === 'GET') {
                $controller->index();
            } elseif ($method === 'POST') {
                $controller->store();
            } else {
                header('Allow: GET, POST');
                ResponseHelper::error('Metodo non consentito', 405);
            }
        } else {
            if ($method === 'GET') {
                $controller->show($id);
            } elseif ($method === 'PUT') {
                $controller->update($id);
            } elseif ($method === 'DELETE') {
                $controller->destroy($id);
            } else {
                header('Allow: GET, PUT, DELETE');
                ResponseHelper::error('Metodo non consentito', 405);
            }
        }
        exit;
    }

    if ($resource === 'prenotazioni' || preg_match('#^prenotazioni/([^/]+)$#', $resource, $matches)) {
        $controller = new PrenotazioneController(new PrenotazioneRepository($db), new AulaRepository($db));
        $id = null;
        if ($resource !== 'prenotazioni') {
            if (!ctype_digit($matches[1]) || (int)$matches[1] < 1) {
                ResponseHelper::error('ID prenotazione non valido', 400);
                exit;
            }
            $id = (int)$matches[1];
        }
        if ($id === null) {
            if ($method === 'GET') {
                $controller->index();
            } elseif ($method === 'PUT') {
                $controller->sync();
            } else {
                header('Allow: GET, PUT');
                ResponseHelper::error('Metodo non consentito', 405);
            }
        } else {
            if ($method === 'DELETE') {
                $controller->destroy($id);
            } else {
                header('Allow: DELETE');
                ResponseHelper::error('Metodo non consentito', 405);
            }
        }
        exit;
    }

    if ($resource === 'utenti' || preg_match('#^utenti/([^/]+)$#', $resource, $matches)) {
        $controller = new UtenteController(new UtenteRepository($db));
        $id = null;
        if ($resource !== 'utenti') {
            if (!ctype_digit($matches[1]) || (int)$matches[1] < 1) {
                ResponseHelper::error('ID utente non valido', 400);
                exit;
            }
            $id = (int)$matches[1];
        }
        if ($id === null) {
            if ($method === 'GET') {
                $controller->index();
            } else {
                header('Allow: GET');
                ResponseHelper::error('Metodo non consentito', 405);
            }
        } else {
            if ($method === 'PUT') {
                $controller->update($id);
            } elseif ($method === 'DELETE') {
                $controller->destroy($id);
            } else {
                header('Allow: PUT, DELETE');
                ResponseHelper::error('Metodo non consentito', 405);
            }
        }
        exit;
    }

    ResponseHelper::error('Endpoint non trovato', 404);
} catch (mysqli_sql_exception $e) {
    if ($e->getCode() === 1062) {
        ResponseHelper::error('Dato duplicato, risorsa già esistente', 409);
    } elseif ($e->getCode() === 1452) {
        ResponseHelper::error('Riferimento a risorse non esistente', 400);
    } else {
        ResponseHelper::error('Errore del database: ' . $e->getMessage(), 500);
    }
} catch (Throwable $e) {
    ResponseHelper::error('Errore interno del server: ' . $e->getMessage(), 500);
}
