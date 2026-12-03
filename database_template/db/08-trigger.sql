-- 08 Trigger pengaman buku besar (LEDGER-02 di panduan developer) · BIONS ERD v1.1
-- Aturan (pasal 9.1 panduan): jurnal yang sudah POSTED tidak pernah diubah atau dihapus. Kesalahan dikoreksi dengan
-- jurnal pembalik (event_type 'REVERSAL', reversal_of_id menunjuk jurnal asal), lalu jurnal baru yang benar.
-- Urutan menulis jurnal: INSERT jurnal berstatus DRAFT -> INSERT baris-barisnya -> UPDATE status menjadi POSTED.
-- Saat berubah menjadi POSTED, trigger memeriksa jurnal punya minimal 2 baris dan debit = kredit.
-- Dijalankan 00-run-all.sql SETELAH 02b-demo.sql (data contoh menulis jurnal POSTED langsung). 01-ddl.sql menghapusnya
-- bersama tabelnya, jadi aman diulang. Kode error: -20101 jurnal POSTED diubah/dihapus, -20102 jurnal tidak seimbang,
-- -20103 baris jurnal POSTED ditambah/diubah/dihapus.

CREATE OR REPLACE TRIGGER bns_trg_ledger_journal_lock
BEFORE UPDATE OR DELETE ON bns_ledger_journal
FOR EACH ROW
DECLARE
  v_baris  NUMBER;
  v_debit  NUMBER;
  v_kredit NUMBER;
BEGIN
  IF :OLD.status = 'POSTED' THEN
    RAISE_APPLICATION_ERROR(-20101, 'Jurnal ' || :OLD.journal_id || ' sudah POSTED: tidak boleh diubah atau dihapus. Koreksi dengan jurnal pembalik (REVERSAL).');
  END IF;
  IF UPDATING AND :NEW.status = 'POSTED' THEN
    SELECT COUNT(*),
           COALESCE(SUM(CASE WHEN side = 'DEBIT' THEN amount END), 0),
           COALESCE(SUM(CASE WHEN side = 'CREDIT' THEN amount END), 0)
      INTO v_baris, v_debit, v_kredit
      FROM bns_ledger_entry
     WHERE journal_id = :NEW.journal_id;
    IF v_baris < 2 OR v_debit <> v_kredit THEN
      RAISE_APPLICATION_ERROR(-20102, 'Jurnal ' || :NEW.journal_id || ' tidak bisa POSTED: ' || v_baris || ' baris, debit ' || v_debit || ', kredit ' || v_kredit || '.');
    END IF;
  END IF;
END;
/

CREATE OR REPLACE TRIGGER bns_trg_ledger_entry_lock
BEFORE INSERT OR UPDATE OR DELETE ON bns_ledger_entry
FOR EACH ROW
DECLARE
  PROCEDURE tolak_jika_posted(p_journal_id NUMBER) IS
    v_status bns_ledger_journal.status%TYPE;
  BEGIN
    SELECT status INTO v_status FROM bns_ledger_journal WHERE journal_id = p_journal_id;
    IF v_status = 'POSTED' THEN
      RAISE_APPLICATION_ERROR(-20103, 'Jurnal ' || p_journal_id || ' sudah POSTED: barisnya tidak boleh ditambah, diubah atau dihapus. Koreksi dengan jurnal pembalik (REVERSAL).');
    END IF;
  EXCEPTION
    WHEN NO_DATA_FOUND THEN NULL; -- jurnal tidak ada: foreign key yang menolak
  END;
BEGIN
  IF INSERTING OR UPDATING THEN tolak_jika_posted(:NEW.journal_id); END IF;
  IF UPDATING OR DELETING THEN tolak_jika_posted(:OLD.journal_id); END IF;
END;
/

SELECT trigger_name, status FROM user_triggers WHERE trigger_name LIKE 'BNS_TRG_%' ORDER BY trigger_name;
