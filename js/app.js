import { router } from './router.js';
import { auth, ripristinaSessione, logout } from './auth.js';
import { TendinaLogin } from './components/TendinaLogin.js';
import { TendinaMenu } from './components/TendinaMenu.js';

try {
    await ripristinaSessione();
} catch (e) {
    console.error(e);
}

const app = Vue.createApp({
    components: {
        TendinaLogin,
        TendinaMenu
    },
    data() {
        return {
            auth,
            errore: '',
            apriLogin: false,
            apriMenu: false
        };
    },
    watch: {
        '$route.fullPath'() {
            this.apriMenu = false;
            this.apriLogin = false;
        }
    },
    methods: {
        apriTendinaLogin() {
            this.errore = '';
            this.apriMenu = false;
            this.apriLogin = true;
        },
        onAccessoRiuscito() {
            this.errore = '';
            this.apriLogin = false;
            const redirect = this.$route.query?.redirect;
            if (redirect && typeof redirect === 'string') {
                this.$router.push(redirect);
            }
        },
        async esci() {
            this.errore = '';
            this.apriMenu = false;
            try {
                await logout();
                if (this.$route.meta?.requiresAuth || this.$route.meta?.role) {
                    this.$router.push('/');
                }
            } catch (e) {
                console.error(e);
                this.errore = 'Errore durante il logout';
            }
        }
    }
});

app.use(router);
app.mount('#app');