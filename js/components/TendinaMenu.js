export const TendinaMenu = {
    props: {
        aperta: { type: Boolean, default: false },
        utente: { type: Object, default: null },
        piani: {
            type: Array,
            default: () => [
                { idpiano: 1, nome: 'Piano Terra' },
                { idpiano: 2, nome: 'Piano Primo' },
                { idpiano: 3, nome: 'Piano Secondo' }
            ]
        }
    },
    emits: ['chiudi', 'apri-login', 'logout'],
    computed: {
        isAdmin() {
            return this.utente && this.utente.ruolo === 'amministrazione';
        }
    },
    methods: {
        vaiA(percorso) {
            this.$router.push(percorso);
            this.$emit('chiudi');
        },
        clicLogin() {
            this.$emit('chiudi');
            this.$emit('apri-login');
        },
        clicLogout() {
            this.$emit('chiudi');
            this.$emit('logout');
        }
    },
    template: `
        <div
            v-if="aperta"
            class="tendina-menu"
            role="dialog"
            aria-label="Menu di navigazione"
            @keydown.esc="$emit('chiudi')"
        >
            <div class="tendina-menu-header">
                <button
                    type="button"
                    class="btn-chiudi-menu"
                    aria-label="Chiudi menu"
                    @click="$emit('chiudi')"
                >
                    &times;
                </button>
            </div>

            <nav class="tendina-menu-links">
                <a href="#/" @click.prevent="vaiA('/')">Home</a>
                <a href="#/cerca" @click.prevent="vaiA('/cerca')">Cerca</a>

                <a
                    v-for="p in piani"
                    :key="p.idpiano"
                    :href="'#/piano/' + p.idpiano"
                    @click.prevent="vaiA('/piano/' + p.idpiano)"
                >
                    {{ p.nome }}
                </a>

                <a v-if="!utente" href="#" @click.prevent="clicLogin">Login</a>
                <a v-else href="#" @click.prevent="clicLogout">Logout</a>

                <a
                    v-if="isAdmin"
                    href="#/gestione-utenti"
                    @click.prevent="vaiA('/gestione-utenti')"
                >
                    Gestione Utenti
                </a>
                <a
                    v-if="isAdmin"
                    href="#/gestione-aule"
                    @click.prevent="vaiA('/gestione-aule')"
                >
                    Gestione Aule
                </a>
            </nav>
        </div>
    `
};