import { useState, useEffect } from 'react';
import { useBlocker } from 'react-router-dom';
import { useUnsavedChanges } from '../../contexts/UnsavedChangesContext';
import { X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function GlobalBlocker() {
  const { isDirty, setIsDirty, saveChanges } = useUnsavedChanges();
  const [isSaving, setIsSaving] = useState(false);

  // useBlocker intercepts navigation if isDirty is true
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname
  );

  const handleSave = async () => {
    if (saveChanges) {
      setIsSaving(true);
      try {
        await saveChanges();
        setIsDirty(false); // Clear dirty state
        if (blocker.state === 'blocked') {
          blocker.proceed();
        }
      } catch (err) {
        console.error('Failed to save before navigating:', err);
      } finally {
        setIsSaving(false);
      }
    }
  };


  const handleCancel = () => {
    if (blocker.state === 'blocked') {
      blocker.reset();
    }
  };

  // If there's an unload event (closing tab or refreshing)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = ''; // Standard way to prompt user in modern browsers
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  if (blocker.state !== 'blocked') return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={handleCancel}
      />
      
      <div className="relative bg-white dark:bg-[#1e2025] rounded-xl shadow-2xl w-full max-w-md flex flex-col transform transition-all animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-white/5">
          <div className="flex items-center gap-2">
            <AlertCircle className="text-yellow-500 w-5 h-5" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Unsaved Changes</h2>
          </div>
          <button 
            onClick={handleCancel}
            className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300 transition-colors p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/5"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            You have unsaved changes on this page. Would you like to save them before leaving?
          </p>
        </div>

        <div className="px-6 py-4 border-t border-gray-100 dark:border-white/5 bg-gray-50 dark:bg-black/20 flex justify-end gap-3 rounded-b-xl">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isSaving}
          >
            Review
          </Button>
          
          {saveChanges && (
            <Button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="bg-primary hover:bg-primary-dark text-white"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
