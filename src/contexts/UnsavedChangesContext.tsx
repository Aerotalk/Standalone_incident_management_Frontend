import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

interface UnsavedChangesContextType {
  isDirty: boolean;
  setIsDirty: (dirty: boolean) => void;
  saveChanges: (() => Promise<void> | void) | null;
  registerSaveAction: (saveFn: () => Promise<void> | void) => void;
  clearSaveAction: () => void;
}

const UnsavedChangesContext = createContext<UnsavedChangesContextType | undefined>(undefined);

export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const [isDirty, setIsDirty] = useState(false);
  const [saveChanges, setSaveChanges] = useState<(() => Promise<void> | void) | null>(null);

  const registerSaveAction = useCallback((saveFn: () => Promise<void> | void) => {
    setSaveChanges(() => saveFn);
  }, []);

  const clearSaveAction = useCallback(() => {
    setSaveChanges(null);
  }, []);

  return (
    <UnsavedChangesContext.Provider
      value={{
        isDirty,
        setIsDirty,
        saveChanges,
        registerSaveAction,
        clearSaveAction
      }}
    >
      {children}
    </UnsavedChangesContext.Provider>
  );
}

export function useUnsavedChanges() {
  const context = useContext(UnsavedChangesContext);
  if (!context) {
    throw new Error('useUnsavedChanges must be used within an UnsavedChangesProvider');
  }
  return context;
}
