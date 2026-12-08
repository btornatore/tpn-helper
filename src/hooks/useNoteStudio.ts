import { useCallback, useEffect, useState } from 'react';
import {
  ALL_KNOWN_PN_TOKEN_KEYS,
  cloneNoteStudio,
  DEFAULT_PN_NOTE_STUDIO,
  loadNoteStudio,
  NOTE_BLOCKS_STORAGE_KEY,
  NOTE_STUDIO_STORAGE_KEY,
  saveNoteStudio,
  type NoteStudioConfig,
} from '../note-blocks';

export function useNoteStudio() {
  const [studio, setStudio] = useState<NoteStudioConfig>(() =>
    loadNoteStudio(
      DEFAULT_PN_NOTE_STUDIO,
      NOTE_STUDIO_STORAGE_KEY,
      NOTE_BLOCKS_STORAGE_KEY,
      ALL_KNOWN_PN_TOKEN_KEYS,
    ),
  );

  useEffect(() => {
    saveNoteStudio(studio, NOTE_STUDIO_STORAGE_KEY);
  }, [studio]);

  const handleSaveStudio = useCallback((next: NoteStudioConfig) => {
    setStudio(cloneNoteStudio(next));
  }, []);

  const handleResetStudio = useCallback(() => {
    setStudio(cloneNoteStudio(DEFAULT_PN_NOTE_STUDIO));
  }, []);

  return {
    studio,
    saveStudio: handleSaveStudio,
    resetStudio: handleResetStudio,
  };
}
