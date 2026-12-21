# Gestionale locale per singola agenzia

Pacchetto tecnico per il collaudo su Windows, macOS o Linux con Node 24 e Docker Compose v2 in modalità container Linux. Usare una copia dedicata dei sorgenti. Non occorrono credenziali cloud. Le immagini, le dipendenze e i font si scaricano alla prima installazione.

Dalla radice del repository eseguire in un terminale interattivo con il proprio utente.

```sh
node locale/gestionale.mjs verifica
node locale/gestionale.mjs installa
```

Inserire nome, email e password del titolare locale. L’installatore crea un amministratore della sola agenzia. Aprire il link di accesso stampato, entrare e scegliere **Accessi e app PC → Installa sul PC**. Per avviare e fermare i servizi senza scaricare nuove immagini usare i comandi seguenti.

```sh
node locale/gestionale.mjs avvia
node locale/gestionale.mjs backup
node locale/gestionale.mjs ferma
```

Il volume Docker contiene i dati. La cartella privata .gestionale-agenzia nella home contiene configurazione e copie pg_dump non cifrate. Proteggere account e disco, conservare una copia cifrata separata e collaudare un ripristino su macchina isolata prima di usare dati reali. Non eliminare volumi o configurazione. Il comando installa inizializza solo un database vuoto, senza aggiornare installazioni preesistenti.

L’accesso è limitato a 127.0.0.1 sulla porta 3210. Restano locali autenticazione, CRM, offerte, itinerari e documenti. Niente sincronizzazione, recupero via email o accesso da altri dispositivi. Le foto esterne e i portali dei fornitori richiedono rete. Non esporre questa installazione su Internet. Per l’accesso dei viaggiatori da remoto utilizzare l’edizione cloud.

Prima della consegna verificare installazione pulita, login, creazione pratica, allegato, riavvio a rete scollegata, persistenza, backup e ripristino. Il controllo verifica convalida la configurazione Compose e legge gli script SQL senza avviare i container.
