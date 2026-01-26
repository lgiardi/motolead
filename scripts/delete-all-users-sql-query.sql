-- ============================================
-- ELIMINAZIONE COMPLETA DI TUTTI GLI UTENTI
-- ============================================
-- ATTENZIONE: Questa query elimina TUTTI i record dalla tabella auth.users
-- Usa con cautela e solo se sei sicuro di voler eliminare tutti gli utenti
-- ============================================

-- Metodo 1: Elimina tutti gli utenti (se permesso)
DELETE FROM auth.users WHERE id IS NOT NULL;

-- ============================================
-- ISTRUZIONI PER L'ESECUZIONE:
-- ============================================
-- 1. Vai su: https://supabase.com/dashboard
-- 2. Seleziona il progetto: xffcrstnyfjthlaurlyx
-- 3. Vai su: SQL Editor (menu laterale sinistro)
-- 4. Clicca su "New query" o crea una nuova query
-- 5. Copia e incolla la query sopra (solo la riga DELETE)
-- 6. Clicca su "Run" (o premi Ctrl+Enter / Cmd+Enter)
-- 7. Verifica il risultato
-- ============================================
-- 
-- NOTA: Se la query fallisce con un errore di permessi, significa che
-- Supabase protegge la tabella auth.users e non permette eliminazioni dirette.
-- In quel caso, gli utenti devono essere eliminati tramite l'Admin API
-- (che abbiamo già fatto con lo script delete-all-users.js)
-- ============================================
