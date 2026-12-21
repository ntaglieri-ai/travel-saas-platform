# VoyageDesk • rollout multi-agenzia

La Preview e la produzione condividono il progetto. Il deploy applicativo non esegue SQL.
Durante la transizione il gestionale usa le appartenenze esistenti solo se PostgREST segnala
che la nuova RPC manca. La protezione completa lato database richiede la migrazione.
Non attivare altre agenzie prima del passaggio.

## Prerequisiti verificati il 20 dicembre 2026

Lo storico remoto contiene 20261130131536, 20261201055654, 20261201201220 e 20261202070624.
La migrazione incrementale richiede agencies, agency_members, trips e trip_open_attempts.
Le RPC esistenti verificano il token nella riga del viaggio, incluso get_trip_by_token.
La rotazione cambia token, slug e PIN. I dispositivi offline rilevano la revoca al successivo contatto.
Il ruolo owner diventa amministratore agenzia ed editor operatore, senza riscrivere gli utenti.
La nuova tabella privata platform_admins è inizialmente vuota e richiede provisioning privilegiato.
Le nuove appartenenze senza ruolo esplicito ricevono editor.

Prima del rilascio approvato verificare il backup, i ruoli e l'unicità degli slug senza
distinzione tra maiuscole e minuscole. Coordinare il passaggio con il frontend compatibile
perché la vecchia versione legge direttamente agencies con la chiave anonima.
Applicare la singola migrazione in transazione. Non eseguire reset né riprodurre le vecchie migrazioni.
Verificare il portale con un viaggio autorizzato, il login e la PWA prima del secondo tenant.
La rotazione invalida i vecchi QR e non è una prova da effettuare su clienti reali.

## Test isolati

Con Node 24 o superiore, installare @electric-sql/pglite@0.5.16 in una directory temporanea,
copiarvi tests e supabase e avviare node tests/isolation.mjs dalla radice della copia.
Eseguire node tests/offline.mjs direttamente nel repository.
Il file tests/legacy.sql simula i contratti preesistenti per PostgreSQL in memoria.
Non è uno script di installazione e non contiene dati di produzione.

## Gestionale e PWA

Dopo la migrazione di isolamento applicare 20261221000100_agency_workspace.sql
in transazione. Prima del rilascio verificare in staging con due agenzie.
Il catalogo è interno. La pubblicazione non modifica siti esterni.
Una richiesta confermata genera un solo portale anche in caso di doppio clic.
Per condividere il viaggio aprire Editor itinerari, selezionare la destinazione,
aggiungere tappe e PDF, tornare alla lista e usare QR o link.
Non inserire dati personali nelle note destinate al viaggiatore.
La PWA memorizza il programma e i nomi dei file per viaggio. I PDF fino a 5 MB
richiedono connessione e link valido. Le copie già scaricate restano sul dispositivo.
Un viaggio disassociato dal CRM resta accessibile finché non si ruotano le credenziali
o si elimina il viaggio. Usare nomi file privi di dati sensibili.
Eseguire anche node tests/workspace.mjs con lo stesso ambiente di tests/isolation.mjs.
