import React from 'react';
import { LogOut, Save, Upload } from 'lucide-react';
import {
  FIELD_LIMITS,
  GST_RATE_PRESETS,
  type GstMode,
  type StudioProfile,
} from '../types/studio';
import { compressImageFile } from '../utils/imageCompression';

interface StudioProfileViewProps {
  profile: StudioProfile;
  userEmail: string | null;
  userName: string | null;
  onSaveProfile: (
    payload: Omit<StudioProfile, 'uid' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onSignOut: () => Promise<void>;
  onNotify: (message: string, isError?: boolean) => void;
}

export const StudioProfileView: React.FC<StudioProfileViewProps> = ({
  profile,
  userEmail,
  userName,
  onSaveProfile,
  onSignOut,
  onNotify,
}) => {
  const [form, setForm] = React.useState({
    studioName: profile.studioName,
    tagline: profile.tagline,
    gstin: profile.gstin,
    address: profile.address,
    phone: profile.phone,
    email: profile.email,
    logoDataUrl: profile.logoDataUrl,
    defaultGstPercent: profile.defaultGstPercent,
    defaultGstMode: profile.defaultGstMode,
    defaultTerms: profile.defaultTerms,
    bankDetails: profile.bankDetails,
  });
  const [isSaving, setIsSaving] = React.useState(false);
  const logoInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setForm({
      studioName: profile.studioName,
      tagline: profile.tagline,
      gstin: profile.gstin,
      address: profile.address,
      phone: profile.phone,
      email: profile.email,
      logoDataUrl: profile.logoDataUrl,
      defaultGstPercent: profile.defaultGstPercent,
      defaultGstMode: profile.defaultGstMode,
      defaultTerms: profile.defaultTerms,
      bankDetails: profile.bankDetails,
    });
  }, [profile]);

  const handleLogoUpload = async (file: File) => {
    try {
      const dataUrl = await compressImageFile(file, { maxDimension: 360, maxChars: 80000 });
      setForm((prev) => ({ ...prev, logoDataUrl: dataUrl }));
      onNotify('Studio logo ready. Click Save Studio Profile to sync.');
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : 'Failed to process studio logo.',
        true
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studioName.trim()) {
      onNotify('Studio name is required.', true);
      return;
    }
    setIsSaving(true);
    try {
      await onSaveProfile(form);
      onNotify('Studio profile and default GST settings saved.');
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : 'Could not save studio profile.',
        true
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div className="bg-white rounded-[32px] border border-[#1F1B16]/10 p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1B16]">
            Studio Branding & Defaults
          </h1>
          <p className="text-xs text-[#6E6559] mt-1">
            Shown at the top and footer of every client PDF proposal you export.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-[#F3EFE6] rounded-full pl-4 pr-2 py-1.5">
          <div className="text-right">
            <p className="text-xs font-semibold text-[#1F1B16] leading-tight">
              {userName || 'Studio Owner'}
            </p>
            <p className="text-[11px] text-[#6E6559] leading-tight">{userEmail}</p>
          </div>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-[#B33A3A] hover:text-white text-[#1F1B16] px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-white rounded-[32px] border border-[#1F1B16]/10 p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-6 border-b border-[#1F1B16]/8">
          <input
            ref={logoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleLogoUpload(file);
              e.target.value = '';
            }}
          />
          <div className="w-24 h-24 rounded-[24px] bg-[#F3EFE6] border border-[#1F1B16]/10 overflow-hidden flex items-center justify-center p-2 shrink-0">
            {form.logoDataUrl ? (
              <img
                src={form.logoDataUrl}
                alt="Studio Logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-[16px]"
              />
            ) : (
              <span className="font-display text-3xl font-semibold text-[#9A6B2F]">
                {(form.studioName || 'L').slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#1F1B16]">Studio Logo Mark</p>
            <p className="text-xs text-[#6E6559]">
              Upload your lighting studio emblem or wordmark for PDF headers.
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EFE6] hover:bg-[#EFE5D3] text-[#1F1B16] px-4 py-2 text-xs font-semibold transition-colors"
              >
                <Upload className="w-3.5 h-3.5 text-[#9A6B2F]" />
                <span>{form.logoDataUrl ? 'Replace Logo' : 'Upload Logo'}</span>
              </button>
              {form.logoDataUrl && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, logoDataUrl: '' }))}
                  className="text-xs font-medium text-[#B33A3A] hover:underline"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
              Studio Name
            </label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.studioName}
              value={form.studioName}
              onChange={(e) => setForm((p) => ({ ...p, studioName: e.target.value }))}
              className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
              Tagline / Specialty
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.tagline}
              value={form.tagline}
              onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
              className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
              Studio GSTIN
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.gstin}
              value={form.gstin}
              onChange={(e) => setForm((p) => ({ ...p, gstin: e.target.value.toUpperCase() }))}
              placeholder="27AABCU9603R1ZM"
              className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm font-mono-tabular text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
              Contact Phone
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.phone}
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+91 98200 12345"
              className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
              Studio Email
            </label>
            <input
              type="email"
              maxLength={FIELD_LIMITS.email}
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
              Showroom Address
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.address}
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              placeholder="14 Kala Ghoda, Fort, Mumbai 400001"
              className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-2.5 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
              Default GST Mode for New Quotes
            </label>
            <div className="grid grid-cols-3 gap-1.5 bg-[#F3EFE6] rounded-full p-1">
              {(
                [
                  { id: 'CGST_SGST', label: 'CGST + SGST' },
                  { id: 'IGST', label: 'IGST' },
                  { id: 'NONE', label: 'No GST' },
                ] as { id: GstMode; label: string }[]
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, defaultGstMode: mode.id }))}
                  className={`py-2 px-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    form.defaultGstMode === mode.id
                      ? 'bg-[#1F1B16] text-white'
                      : 'text-[#6E6559] hover:text-[#1F1B16]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
              Default GST Slab (%)
            </label>
            <div className="flex items-center gap-1.5">
              {GST_RATE_PRESETS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, defaultGstPercent: rate }))}
                  className={`flex-1 py-2 rounded-full text-xs font-mono-tabular font-semibold transition-colors ${
                    form.defaultGstPercent === rate
                      ? 'bg-[#9A6B2F] text-white'
                      : 'bg-[#F3EFE6] text-[#1F1B16] hover:bg-[#EFE5D3]'
                  }`}
                >
                  {rate}%
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
              Default Terms & Conditions
            </label>
            <textarea
              rows={4}
              maxLength={FIELD_LIMITS.terms}
              value={form.defaultTerms}
              onChange={(e) => setForm((p) => ({ ...p, defaultTerms: e.target.value }))}
              className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-3 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6E6559] mb-1.5">
              Bank Account & UPI Details
            </label>
            <textarea
              rows={4}
              maxLength={FIELD_LIMITS.bankDetails}
              value={form.bankDetails}
              onChange={(e) => setForm((p) => ({ ...p, bankDetails: e.target.value }))}
              placeholder="Account Name, Bank, A/C No., IFSC Code, UPI ID"
              className="w-full rounded-2xl bg-[#FBF9F5] border border-[#1F1B16]/12 px-4 py-3 text-sm text-[#1F1B16] focus:outline-none focus:border-[#9A6B2F] resize-none"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-full bg-[#9A6B2F] hover:bg-[#825823] disabled:opacity-60 text-white px-7 py-3 text-sm font-semibold transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving Profile...' : 'Save Studio Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
