import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Save, Loader2, CheckCircle2, Eye } from 'lucide-react';
import { api } from '../lib/api';
import { State } from 'country-state-city';
import CustomSelect from '@/components/ui/CustomSelect';
import SharedPhoneInput from '@/components/shared/SharedPhoneInput';
import { formStyles } from '@/components/ui/form-styles';
import { FormSection, FormGrid, FormRow } from '@/components/ui/FormLayout';
import { useUnsavedChanges } from '../contexts/UnsavedChangesContext';
import { useAuth } from '../contexts/AuthContext';

interface OrgData {
  organisationName: string;
  logoFileId?: string;
  industry: string;
  gstNumber: string;
  panNumber: string;
  registeredAddress: string;
  city: string;
  state: string;
  pinCode: string;
  primaryContactName: string;
  primaryPhone: string;
  primaryEmail: string;
  financialYearStart: string;
}

const Field = ({
  label,
  type = "text",
  required = false,
  value,
  onChange,
  disabled = false,
  maxLength
}: {
  label: string,
  type?: string,
  required?: boolean,
  value: string,
  onChange: (val: string) => void,
  disabled?: boolean,
  maxLength?: number
}) => (
  <div>
    <label className={formStyles.label}>
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <input
      type={type}
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      maxLength={maxLength}
      className={formStyles.field(false, disabled)}
    />
  </div>
);

export default function OrgProfileOverview() {
  const { user } = useAuth();
  const { setIsDirty, registerSaveAction, clearSaveAction } = useUnsavedChanges();
  const [formData, setFormData] = useState<Partial<OrgData>>({
    financialYearStart: 'April',
    primaryEmail: user?.email || ''
  });
  
  const [logoFile, setLogoFile] = useState<File | null>(null);
  
  const statesList = useMemo(() => State.getStatesOfCountry('IN'), []);
  
  const [isSaving, setIsSaving] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const API_BASE_URL = import.meta.env.VITE_API_URL || '';

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setIsLoading(true);
      const data = await api.get('/admin/organization/profile').catch(() => ({})); 
      
      setFormData(prev => ({
        ...prev,
        ...data,
        primaryEmail: data.primaryEmail || prev.primaryEmail || user?.email || '',
        financialYearStart: data.financialYearStart || 'April'
      }));
    } catch (err) {
      console.error('Failed to load org profile', err);
    } finally {
      setIsLoading(false);
    }
  };

  const uploadFile = async (file: File): Promise<string | null> => {
    try {
      const uploadData = new FormData();
      uploadData.append('file', file);
      const res = await api.post('/admin/files/upload', uploadData);
      return res.id || null;
    } catch (err) {
      console.error('Failed to upload file', err);
      toast.error(`Failed to upload ${file.name}`);
      return null;
    }
  };

  const performSave = async () => {
    setIsSaving(true);
    try {
      let { logoFileId } = formData;
      if (logoFile) {
        const id = await uploadFile(logoFile);
        if (id) logoFileId = id;
      }
      
      const payload = {
        ...formData,
        logoFileId
      };

      await api.put('/admin/organization/profile', payload);

      setIsDirty(false);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    } catch (err) {
      console.error('Failed to update organization profile', err);
      toast.error('Failed to update organization profile');
      throw err;
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    await performSave();
  };

  const performSaveRef = useRef(performSave);
  useEffect(() => {
    performSaveRef.current = performSave;
  });

  const stableSave = useCallback(() => performSaveRef.current(), []);

  useEffect(() => {
    registerSaveAction(stableSave);
    return () => clearSaveAction();
  }, [registerSaveAction, clearSaveAction, stableSave]);

  const updateField = (field: keyof OrgData, value: string) => {
    setIsDirty(true);
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const FileUploadField = ({
    label,
    fileId,
    file,
    onChange
  }: {
    label: string;
    fileId?: string;
    file: File | null;
    onChange: (f: File | null) => void;
  }) => (
    <div>
      <label className={`${formStyles.label} flex items-center justify-between`}>
        <span>{label}</span>
        {fileId && (
          <a href={`${API_BASE_URL}/admin/files/${fileId}`} target="_blank" rel="noreferrer" className="text-[10px] text-primary dark:text-secondary hover:underline flex items-center gap-1">
            <Eye size={12} /> View Current
          </a>
        )}
      </label>
      <div className="flex flex-col gap-2">
        {file ? (
          <div className="h-14 w-auto max-w-[120px] bg-white dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-sm p-1.5 flex items-center justify-center">
            <img src={URL.createObjectURL(file)} alt={`${label} Preview`} className="max-h-full max-w-full object-contain" />
          </div>
        ) : fileId && (
          <div className="h-14 w-auto max-w-[120px] bg-white dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-sm p-1.5 flex items-center justify-center">
            <img src={`${API_BASE_URL}/admin/files/${fileId}`} alt={label} className="max-h-full max-w-full object-contain" />
          </div>
        )}
        <input
          type="file"
          accept="image/png, image/jpeg"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f && f.size > 2 * 1024 * 1024) {
               toast.error("File size must be under 2MB");
               return;
            }
            onChange(f || null);
          }}
          className="w-full px-3 py-1.5 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-sm text-sm text-gray-900 dark:text-gray-400 file:mr-4 file:py-1 file:px-3 file:rounded-sm file:border-0 file:text-xs file:font-semibold file:bg-gray-200 dark:file:bg-white/10 file:text-gray-700 dark:file:text-gray-300 hover:file:bg-gray-300 dark:hover:file:bg-white/20 transition-all cursor-pointer"
        />
      </div>
    </div>
  );

  return (
    <div className="w-full space-y-6 relative">
      <div className={`fixed bottom-6 right-6 flex items-center gap-3 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800/50 text-green-700 dark:text-green-400 px-4 py-3 rounded-sm shadow-lg transition-all duration-300 transform z-50 ${showToast ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0 pointer-events-none'}`}>
        <CheckCircle2 size={20} />
        <span className="text-sm font-medium">Organisation profile updated successfully!</span>
      </div>

      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
            Organisation Profile
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Manage your master organisation record.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            form="org-profile-form"
            disabled={isSaving || isLoading}
            className="flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-primary hover:bg-primary-dark rounded-sm transition-colors shadow-sm disabled:opacity-80 disabled:cursor-not-allowed min-w-[140px] justify-center"
          >
            {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {isSaving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white dark:bg-[#181a1f] rounded-xl border border-gray-200 dark:border-white/10 shadow-sm p-12 flex flex-col items-center justify-center min-h-[400px]">
          <Loader2 size={48} className="animate-spin text-primary mb-4" />
          <p className="text-gray-500 dark:text-gray-400 font-medium animate-pulse">Loading organisation details...</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#181a1f] rounded-xl border border-gray-200 dark:border-white/10 shadow-sm p-6 lg:p-8">
          <form id="org-profile-form" onSubmit={handleSubmit} className="space-y-10 pb-4">
            
            <FormSection title="General Information">
              <FormGrid columns={3}>
                <Field 
                  label="Organisation Name" 
                  required 
                  value={formData.organisationName || ''} 
                  onChange={(val) => updateField('organisationName', val)} 
                  maxLength={100}
                />
                
                <div>
                  <label className={formStyles.label}>Industry <span className="text-red-500">*</span></label>
                  <CustomSelect
                    value={formData.industry || ''}
                    onChange={(val) => updateField('industry', val)}
                    options={[
                      { label: 'Manufacturing', value: 'Manufacturing' },
                      { label: 'Trading', value: 'Trading' },
                      { label: 'Services', value: 'Services' },
                      { label: 'Construction', value: 'Construction' },
                      { label: 'IT', value: 'IT' },
                      { label: 'Other', value: 'Other' }
                    ]}
                  />
                </div>
                
                <div>
                  <label className={formStyles.label}>Financial Year Start <span className="text-red-500">*</span></label>
                  <CustomSelect
                    value={formData.financialYearStart || 'April'}
                    onChange={(val) => updateField('financialYearStart', val)}
                    options={['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => ({ label: m, value: m }))}
                  />
                </div>
                
                <Field 
                  label="GST Number" 
                  value={formData.gstNumber || ''} 
                  onChange={(val) => updateField('gstNumber', val)} 
                  maxLength={15}
                />
                
                <Field 
                  label="PAN Number" 
                  value={formData.panNumber || ''} 
                  onChange={(val) => updateField('panNumber', val)} 
                  maxLength={10}
                />
                
                <div />

                <FileUploadField
                  label="Organisation Logo"
                  fileId={formData.logoFileId}
                  file={logoFile}
                  onChange={(f) => { setLogoFile(f); setIsDirty(true); }}
                />
              </FormGrid>
            </FormSection>

            <FormSection title="Address Details">
              <FormGrid columns={3}>
                <FormRow>
                  <label className={formStyles.label}>Registered Address <span className="text-red-500">*</span></label>
                  <textarea
                    required
                    value={formData.registeredAddress || ''}
                    onChange={(e) => updateField('registeredAddress', e.target.value)}
                    className={formStyles.textarea()}
                    rows={3}
                  />
                </FormRow>
                
                <Field 
                  label="City" 
                  required 
                  value={formData.city || ''} 
                  onChange={(val) => updateField('city', val)} 
                />
                
                <div>
                  <label className={formStyles.label}>State <span className="text-red-500">*</span></label>
                  <CustomSelect
                    value={formData.state || ''}
                    onChange={(val) => updateField('state', val)}
                    options={statesList.map((s: any) => ({ label: s.name, value: s.name }))}
                  />
                </div>
                
                <Field 
                  label="PIN / Postal Code" 
                  required 
                  value={formData.pinCode || ''} 
                  onChange={(val) => updateField('pinCode', val)} 
                />
              </FormGrid>
            </FormSection>

            <FormSection title="Primary Contact">
              <FormGrid columns={3}>
                <Field 
                  label="Primary Contact Name" 
                  required 
                  value={formData.primaryContactName || ''} 
                  onChange={(val) => updateField('primaryContactName', val)} 
                />
                
                <div>
                  <label className={formStyles.label}>Primary Phone <span className="text-red-500">*</span></label>
                  <SharedPhoneInput
                    value={formData.primaryPhone || ''}
                    onChange={(val) => updateField('primaryPhone', val)}
                    defaultCountry="IN"
                  />
                </div>
                
                <Field 
                  label="Primary Email" 
                  type="email"
                  required 
                  disabled
                  value={formData.primaryEmail || ''} 
                  onChange={(val) => updateField('primaryEmail', val)} 
                />
              </FormGrid>
            </FormSection>

          </form>
        </div>
      )}
    </div>
  );
}
