// Chiama un endpoint di ./api/ e gestisce 204, errori HTTP e parsing JSON
export async function richiestaAPI(path, options = {}) {
    const risposta = await fetch('./api/' + path, { cache: 'no-store', ...options });
    if (risposta.status === 204) return null;

    const dati = await risposta.json();
    if (!risposta.ok) {
        const errore = new Error(dati.errore || 'Errore HTTP: ' + risposta.status);
        errore.status = risposta.status;
        throw errore;
    }
    return dati;
}

// Prepara method, header JSON e body per POST/PUT/PATCH
export function jsonOptions(method, dati) {
    return {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dati)
    };
}

// Wrapper per le risorse di UniAule
export function caricaPiani() {
    return richiestaAPI('piani');
}

export function caricaAule() {
    return richiestaAPI('aule');
}

export function caricaPrenotazioni(data) {
    const query = data ? `?data=${encodeURIComponent(data)}` : '';
    return richiestaAPI(`prenotazioni${query}`);
}