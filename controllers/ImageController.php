<?php
class ImageController {
    public function store() {
        if (!isset($_SESSION['autore'])) {
            ResponseHelper::error('Login richiesto', 401);
            return;
        }
        $file = $_FILES['immagine'] ?? null;
        if (!$file || $file['error'] !== UPLOAD_ERR_OK || $file['size'] > 2 * 1024 * 1024) {
            ResponseHelper::error('Immagine mancante o superiore a 2 MB', 400);
            return;
        }
        $types = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp'
        ];
        $info = getimagesize($file['tmp_name']);
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
        if (!$info || !isset($types[$mime]) || $info['mime'] !== $mime) {
            ResponseHelper::error('Formato immagine non valido', 400);
            return;
        }
        $name = bin2hex(random_bytes(16)) . '.' . $types[$mime];
        if (!move_uploaded_file($file['tmp_name'], __DIR__ . '/../img/' . $name)) {
            ResponseHelper::error('Salvataggio immagine fallito', 500);
            return;
        }
        ResponseHelper::json(['imgarticolo' => $name], 201);
    }
}
