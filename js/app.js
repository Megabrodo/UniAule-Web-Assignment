import { router } from './router.js';
import { auth, ripristinaSessione, logout } from './auth.js';
import { Sidebar } from './components/Sidebar.js';

try {
    await ripristinaSessione();
} catch (e) {
    console.error(e);
}

const app = Vue.createApp({
    components: { Sidebar },
    data() {
        return {
            auth,
            errore: ''
        };
    },
    methods: {
        async esci() {
            /* TODO */
            try {
                await logout();
                this.$router.push("/");
            } catch (e) {
                console.error(e);
            }
        }
    }
});
app.use(router);
app.mount('#app');
