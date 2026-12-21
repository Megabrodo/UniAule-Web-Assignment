import { richiestaAPI, modifiche } from '../data.js';
export const Sidebar = {
    data() {
        return {
            articoli: [],
            categorie: [],
            errore: '',
            versione: modifiche
        };
    },
    watch: {
        versione: { immediate: true, handler: 'carica' }
    },
    methods: {
        async carica() {
            try {
                /* TODO */
                const [casuali, categorie] = await Promise.all([
                    richiestaAPI('articoli/casuali'),
                    richiestaAPI('categorie')
                ])

                this.articoli = casuali.map(articolo => ({
                    id: articolo.idarticolo,
                    titolo: articolo.titoloarticolo,
                    immagine: './img/' + encodeURIComponent(articolo.imgarticolo) 
                }));
                this.categorie = categorie;

                this.errore = "";
            } catch (e) {
                this.errore = e;
                console.error(e);
            }
        }
    },
    template: `
        <aside>
            <p v-if="errore" class="errore">{{ errore }}</p>
            <section>
                <h2>Articoli casuali</h2>
                <ul class="popular-posts">
                    <li v-for="a in articoli" :key="a.id">
                        <img :src="a.immagine" alt="">
                        <router-link :to="'/articolo/' + a.id">{{ a.titolo }}</router-link>
                    </li>
                </ul>
            </section>
            <section>
                <h2>Categorie</h2>
                <ul>
                    <li v-for="c in categorie" :key="c.idcategoria">
                        <router-link :to="'/categoria/' + c.nomecategoria">{{ c.nomecategoria }}</router-link>
                    </li>
                </ul>
            </section>
        </aside>
    `
};
