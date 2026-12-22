import { richiestaAPI, jsonOptions } from './data.js';

// Stato reattivo condiviso tra app.js, router.js e le viste
export const auth = Vue.reactive({
    utente: null
});

function estraiUtente(dati) {
    if (!dati || typeof dati !== 'object') return null;
    const candidato = 'utente' in dati ? dati.utente : dati;
    if (!candidato || typeof candidato !== 'object') return null;
    const id = candidato.idutente ?? candidato.id ?? null;
    return id ? candidato : null;
}

// Ripristina la sessione PHP all'avvio
export async function ripristinaSessione() {
    try {
        const dati = await richiestaAPI('sessione');
        auth.utente = estraiUtente(dati);
    } catch (e) {
        auth.utente = null;
        throw e;
    }
}

// Login con credenziali
export async function login(credenziali) {
    const dati = await richiestaAPI('login', jsonOptions('POST', credenziali));
    auth.utente = estraiUtente(dati);
    return auth.utente;
}

// Registrazione di un nuovo account (default ruolo studente)
export async function registra(datiAccount) {
    const dati = await richiestaAPI('registrazione', jsonOptions('POST', datiAccount));
    auth.utente = estraiUtente(dati);
    return auth.utente;
}

// Logout lato server e pulizia stato locale
export async function logout() {
    try {
        await richiestaAPI('logout', { method: 'POST' });
    } finally {
        auth.utente = null;
    }
}