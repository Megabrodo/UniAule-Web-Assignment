import { richiestaAPI, jsonOptions, caricaAule, caricaPiani } from '../data.js';

const STATI_AULA = [
    { value: 'usabile', label: 'Usabile' },
    { value: 'manutenzione', label: 'In Manutenzione' }
];

export const GestioneAule = {
    data() {
        return {
            aule: [],
            piani: [],
            stati: STATI_AULA,
            nuovaAula: {
                nome: '',
                idpiano: '',
                capienza: 0,
                stato: 'usabile'
            },
            filtroNome: '',
            filtroPiano: '',
            paginaCorrente: 1,
            perPagina: 10,
            modifiche: {},
            inSalvataggio: false,
            caricamento: true,
            errore: null,
            messaggio: ''
        };
    },
    watch: {
        filtroNome() {
            this.paginaCorrente = 1;
        },
        filtroPiano() {
            this.paginaCorrente = 1;
        }
    },
    computed: {
        auleFiltrate() {
            const q = this.filtroNome.trim().toLowerCase();
            return this.aule.filter(a => {
                if (q && !(a.nome || '').toLowerCase().includes(q)) return false;
                if (this.filtroPiano && Number(a.idpiano) !== Number(this.filtroPiano)) return false;
                return true;
            });
        },
        totalePagine() {
            return Math.max(1, Math.ceil(this.auleFiltrate.length / this.perPagina));
        },
        aulePaginate() {
            const start = (this.paginaCorrente - 1) * this.perPagina;
            return this.auleFiltrate.slice(start, start + this.perPagina);
        },
        haModifiche() {
            return Object.keys(this.modifiche).length > 0;
        }
    },
    async mounted() {
        await this.caricaDati();
    },
    methods: {
        // Restituisce il valore attuale di un campo (modificato in sospeso oppure originale)
        valoreCampo(aula, campo) {
            const id = Number(aula.idaula);
            if (this.modifiche[id] && campo in this.modifiche[id]) {
                return this.modifiche[id][campo];
            }
            return aula[campo];
        },
        segnaModifica(aula, campo, valore) {
            const id = Number(aula.idaula);
            this.messaggio = '';
            let nuovoValore = valore;
            if (campo === 'idpiano' || campo == 'capienza') {
                nuovoValore = Number(valore) || 0;
            } else if (campo === 'nome') {
                nuovoValore = String(valore).trim();
            }

            const modifica = {
                nome: this.valoreCampo(aula, 'nome'),
                idpiano: Number(this.valoreCampo(aula, 'idpiano')),
                capienza: Number(this.valoreCampo(aula, 'capienza')),
                stato: this.valoreCampo(aula, 'stato'),
                [campo]: nuovoValore
            };

            const identica = modifica.nome === String(aula.nome) && modifica.idpiano === Number(aula.idpiano) &&
             modifica.capienza === Number(aula.capienza) && modifica.stato === String(aula.stato);
            if (identica) {
                const copia = { ...this.modifiche };
                delete copia[id];
                this.modifiche = copia;
            } else {
                this.modifiche = { ...this.modifiche, [id]: modifica };
            }
        },
        async caricaDati() {
            this.caricamento = true;
            this.errore = null;
            try {
                const [aule, piani] = await Promise.all([
                    caricaAule(),
                    caricaPiani(),
                ]);
                this.aule = aule;
                this.piani = piani;
                if (this.piani.length && !this.nuovaAula.idpiano) {
                    this.nuovaAula.idpiano = Number(this.piani[0].idpiano);
                }
                this.modifiche = {};
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Impossibile caricare aule e piani.';
            } finally {
                this.caricamento = false;
            }
        },
        async creaAula() {
            if (this.inSalvataggio)
                return;
            const nome = this.nuovaAula.nome.trim();
            const idpiano = Number(this.nuovaAula.idpiano);
            const capienza = Number(this.nuovaAula.capienza);
            const stato = this.nuovaAula.stato;
            if (!nome || idpiano < 1 || capienza < 0) {
                this.errore = 'Inserisci un nome, un piano e una capienza validi.';
                return;
            }

            this.inSalvataggio = true;
            this.errore = null;
            this.messaggio = '';
            try {
                const aula = await richiestaAPI('aule', jsonOptions('POST', {
                    nome,
                    idpiano,
                    capienza,
                    stato
                }));
                this.aule.push(aula);
                this.nuovaAula.nome = '';
                this.nuovaAula.capienza = 0;
                this.nuovaAula.stato = 'usabile';
                this.messaggio = 'Aula creata con successo';
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Errore durante la creazione della aula';
            } finally {
                this.inSalvataggio = false;
            }
        },
        async salvaModifiche() {
            if (!this.haModifiche || this.inSalvataggio) return;
            this.inSalvataggio = true;
            this.errore = null;
            this.messaggio = '';
            const entries = Object.entries(this.modifiche);

            try {
                for (const [id, dati] of entries) {
                    const res = await richiestaAPI(`aule/${id}`, jsonOptions('PUT',  dati));
                    const idx = this.aule.findIndex(aula => Number(aula.idaula) === Number(id));
                    if (idx !== -1) {
                        this.aule[idx] = {
                            ...this.aule[idx],
                            ...(res && typeof res === 'object' ? res : dati)
                        };
                    }
                }
                this.modifiche = {};
                this.messaggio = 'Modifiche alle aule salvate.';
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Errore durante il salvataggio delle modifiche.';
                await this.caricaDati();
            } finally {
                this.inSalvataggio = false;
            }
        },
        async eliminaAula(aula) {
            const id = Number(aula.idaula);
            if (!window.confirm('Eliminare la seguente aula? Eliminerai anche le relative prenotazioni.')) return;

            this.inSalvataggio = true;
            this.errore = null;
            this.messaggio = '';
            try {
                await richiestaAPI(`aule/${id}`, { method: 'DELETE' });
                this.aule = this.aule.filter(aula => Number(aula.idaula) !== id);
                if (this.modifiche[id]) {
                    const copia = { ...this.modifiche };
                    delete copia[id];
                    this.modifiche = copia;
                }
                if (this.paginaCorrente > this.totalePagine) {
                    this.paginaCorrente = this.totalePagine;
                }
                this.messaggio = 'Aula eliminata.';
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Errore durante la eliminazione.';
            } finally {
                this.inSalvataggio = false;
            }
        }
    },
    template: `
        <section class="gestione-aule">
            <h2>Gestione Aule</h2>

            <form class="aula-form" @submit.prevent="creaAula">
                <h3>Aggiungi una nuova aula</h3>
                <label>
                    Nome
                    <input
                        type="text"
                        v-model.trim="nuovaAula.nome"
                        placeholder="Aula 101"
                        required
                        :disabled="inSalvataggio"
                    >
                </label>
                <label>
                    Piano
                    <select v-model.number="nuovaAula.idpiano" required :disabled="inSalvataggio">
                        <option v-for="p in piani" :key="p.idpiano" :value="Number(p.idpiano)">
                            {{ p.nome }}
                        </option>
                    </select>
                </label>
                <label>
                    Capienza
                    <input
                        type="number"
                        min="0"
                        step="5"
                        v-model.number="nuovaAula.capienza"
                        required
                        :disabled="inSalvataggio"
                    >
                </label>
                <label>
                    Stato
                    <select v-model="nuovaAula.stato" :disabled="inSalvataggio">
                        <option v-for="s in stati" :key="s.value" :value="s.value">
                            {{ s.label }}
                        </option>
                    </select>
                </label>
                <button type="submit" :disabled="inSalvataggio">
                    {{ inSalvataggio ? 'Creazione in corso...' : 'Aggiungi' }}
                </button>
            </form>    

            <div class="aule-toolbar">
                <input
                    type="search"
                    class="search-aula"
                    v-model="filtroNome"
                    placeholder="Cerca per il nome"
                    aria-label="Cerca una aula per il nome"
                >
                <select v-model="filtroPiano" aria-label="Filtra per piano">
                    <option value="">Tutti i piani</option>
                    <option v-for="p in piani" :key="p.idpiano" :value="Number(p.idpiano)">
                      {{ p.nome }}
                    </option>
                </select>
                <button
                    type="button"
                    class="btn-salva"
                    :disabled="!haModifiche || inSalvataggio"
                    @click="salvaModifiche"
                >
                    {{ inSalvataggio ? 'Salvataggio...' : 'Salva' }}
                </button>
            </div>

            <p v-if="messaggio" class="stato">{{ messaggio }}</p>
            <p v-if="caricamento" class="stato">Caricamento aule...</p>
            <p v-else-if="errore" class="errore-caricamento">{{ errore }}</p>
            <p v-else-if="!aulePaginate.length" class="stato">Nessun aula trovata.</p>

            <div v-else class="aule-lista-box">
                <div
                    v-for="aula in aulePaginate"
                    :key="aula.idaula"
                    class="aula-riga"
                >
                    <div class="aula-campi">
                        <input
                            type="text"
                            :value="valoreCampo(aula, 'nome')"
                            aria-label="Nome Aula"
                            :disabled="inSalvataggio"
                            @input="segnaModifica(aula, 'nome', $event.target.value)"
                        >
                        <select
                            :value="Number(valoreCampo(aula, 'idpiano'))"
                            :disabled="inSalvataggio"
                            aria-label="Piano Aula"
                            @change="segnaModifica(aula, 'idpiano', $event.target.value)"
                        >
                            <option v-for="p in piani" :key="p.idpiano" :value="Number(p.idpiano)">
                                {{ p.nome }}
                            </option>
                        </select>
                        <label>
                            Posti
                            <input
                                type="number"
                                min="0"
                                step="1"
                                :value="Number(valoreCampo(aula, 'capienza'))"
                                aria-label="Capienza Aula"
                                :disabled="inSalvataggio"
                                @input="segnaModifica(aula, 'capienza', $event.target.value)"
                            >
                        </label>
                        <select
                            :value="valoreCampo(aula, 'stato')"
                            :disabled="inSalvataggio"
                            aria-label="Stato Aula"
                            @change="segnaModifica(aula, 'stato', $event.target.value)"
                        >
                            <option v-for="s in stati" :key="s.value" :value="s.value">
                                {{ s.value }}
                            </option>
                        </select>
                    </div>

                    <button
                        type="button"
                        class="btn-cestino"
                        title="Elimina aula"
                        aria-label="Elimina aula"
                        :disabled="inSalvataggio"
                        @click="eliminaAula(aula)"
                    >
                        &#128465;
                    </button>
                </div>
            </div>

            <nav v-if="!caricamento && auleFiltrate.length" class="paginazione" aria-label="Paginazione aule">
                <button
                    type="button"
                    :disabled="paginaCorrente <= 1"
                    @click="paginaCorrente--"
                >
                    &lt; Precedente
                </button>

                <button
                    v-for="p in totalePagine"
                    :key="p"
                    type="button"
                    :class="{ attiva: p === paginaCorrente }"
                    @click="paginaCorrente = p"
                >
                    {{ p }}
                </button>

                <button
                    type="button"
                    :disabled="paginaCorrente >= totalePagine"
                    @click="paginaCorrente++"
                >
                    Successivo &gt;
                </button>
            </nav>
        </section>
    `
};