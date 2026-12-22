import { login, registra } from '../auth.js';

export const TendinaLogin = {
    props: {
        aperta: { type: Boolean, default: false }
    },
    emits: ['chiudi', 'accesso-riuscito'],
    data() {
        return {
            modalita: 'login', // 'login' | 'register'
            nome: '',
            email: '',
            password: '',
            errore: '',
            messaggio: '',
            inCorso: false
        };
    },
    watch: {
        aperta(val) {
            if (!val) {
                this.errore = '';
                this.messaggio = '';
                this.password = '';
            }
        }
    },
    methods: {
        cambiaModalita(nuova) {
            this.modalita = nuova;
            this.errore = '';
            this.messaggio = '';
        },
        async invia() {
            this.errore = '';
            this.messaggio = '';
            this.inCorso = true;
            try {
                if (this.modalita === 'login') {
                    await login({ email: this.email, password: this.password });
                    this.password = '';
                    this.$emit('accesso-riuscito');
                    this.$emit('chiudi');
                } else {
                    const res = await registra({
                        nome: this.nome,
                        email: this.email,
                        password: this.password
                    });
                    this.password = '';
                    this.nome = '';
                    this.messaggio = res?.messaggio || 'Account creato con ruolo studente.';
                    this.modalita = 'login';
                }
            } catch (e) {
                this.errore = e.message || 'Operazione non riuscita.';
            } finally {
                this.inCorso = false;
            }
        }
    },
    template: `
        <div
            v-if="aperta"
            class="tendina-login"
            role="dialog"
            aria-label="Accesso e registrazione"
            @keydown.esc="$emit('chiudi')"
        >
            <div class="tendina-tabs">
                <button
                    type="button"
                    :class="{ attiva: modalita === 'login' }"
                    @click="cambiaModalita('login')"
                >
                    Accedi
                </button>
                <button
                    type="button"
                    :class="{ attiva: modalita === 'register' }"
                    @click="cambiaModalita('register')"
                >
                    Registrati
                </button>
            </div>

            <form @submit.prevent="invia">
                <label v-if="modalita === 'register'">
                    Nome e cognome
                    <input type="text" v-model.trim="nome" required autocomplete="name">
                </label>

                <label>
                    Email
                    <input type="email" v-model.trim="email" required autocomplete="username">
                </label>

                <label>
                    Password
                    <input
                        type="password"
                        v-model="password"
                        required
                        :autocomplete="modalita === 'login' ? 'current-password' : 'new-password'"
                    >
                </label>

                <p v-if="messaggio" class="stato">{{ messaggio }}</p>
                <p v-if="errore" class="errore-caricamento">{{ errore }}</p>

                <div class="tendina-azioni">
                    <button type="submit" :disabled="inCorso">
                        {{ inCorso ? 'Attendere...' : (modalita === 'login' ? 'Accedi' : 'Crea account') }}
                    </button>
                    <button type="button" @click="$emit('chiudi')">Chiudi</button>
                </div>
            </form>
        </div>
    `
};