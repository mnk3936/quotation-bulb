import React from 'react';
import {
  Building2,
  Check,
  LogOut,
  Moon,
  Palette,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sun,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  FIELD_LIMITS,
  GST_RATE_PRESETS,
  type GstMode,
  type StudioProfile,
} from '../types/studio';
import {
  ACCENT_PRESETS,
  getDefaultAccentForTheme,
  getDefaultAccentNameForTheme,
  normalizeHex,
  type ThemeMode,
} from '../utils/accentTheme';
import { compressImageFile } from '../utils/imageCompression';
import { Button } from './Button';

interface StudioProfileViewProps {
  isOpen: boolean;
  onClose: () => void;
  profile: StudioProfile;
  userEmail: string | null;
  userName: string | null;
  themeMode: ThemeMode;
  onChangeThemeMode: (mode: ThemeMode) => void;
  accentHex: string;
  onChangeAccentHex: (hex: string) => void;
  onSaveProfile: (
    payload: Omit<StudioProfile, 'uid' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onSignOut: () => Promise<void>;
  onNotify: (message: string, isError?: boolean) => void;
}

type SettingsTab = 'profile' | 'preferences' | 'account';

export const StudioProfileView: React.FC<StudioProfileViewProps> = ({
  isOpen,
  onClose,
  profile,
  themeMode,
  onChangeThemeMode,
  accentHex,
  onChangeAccentHex,
  onSaveProfile,
  onSignOut,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = React.useState<SettingsTab>('profile');
  const [hexInput, setHexInput] = React.useState(accentHex);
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
    setHexInput(accentHex);
  }, [accentHex]);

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
      const dataUrl = await compressImageFile(file, {
        maxDimension: 360,
        maxChars: 80000,
      });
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

  const handleSelectAccent = (hex: string, label?: string) => {
    onChangeAccentHex(hex);
    setHexInput(hex.toUpperCase());
    onNotify(label ? `Accent updated to ${label}.` : 'Accent color updated.');
  };

  const handleHexInputChange = (val: string) => {
    setHexInput(val);
    const valid = normalizeHex(val);
    if (valid) {
      onChangeAccentHex(valid);
    }
  };

  const defaultAccentHex = getDefaultAccentForTheme(themeMode);
  const defaultAccentName = getDefaultAccentNameForTheme(themeMode);

  const handleSelectTheme = (mode: ThemeMode) => {
    if (mode === themeMode) return;
    onChangeThemeMode(mode);
    onNotify(
      mode === 'light'
        ? 'Switched to Ice Mist Light theme.'
        : 'Switched to Cobalt Obsidian Dark theme.'
    );
  };

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const inputClass =
    'w-full rounded-lg bg-input border border-hairline-strong px-3 py-2 text-sm text-primary placeholder:text-muted focus:outline-none focus:border-accent';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Studio settings"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-card rounded-2xl border border-hairline-strong w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden shadow-[var(--preview-shadow)]">
        {/* Settings Header */}
        <div className="px-6 pt-5 pb-0 border-b border-hairline space-y-4 shrink-0 bg-card">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-medium text-primary tracking-[-0.02em]">
                Settings
              </h2>
              <p className="text-xs text-muted mt-1">
                Edit business details, default GST rates, and app theme
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="w-9 h-9 rounded-full bg-negative-soft hover:bg-negative/20 border border-negative-border flex items-center justify-center text-negative transition-colors duration-150 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Settings Sub-Navigation */}
          <div className="flex items-center gap-6 overflow-x-auto" role="tablist" aria-label="Settings sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'profile'}
              onClick={() => setActiveTab('profile')}
              className={`inline-flex items-center gap-2 pb-3 text-sm font-medium border-b-2 transition-colors duration-150 whitespace-nowrap ${
                activeTab === 'profile'
                  ? 'border-accent text-primary'
                  : 'border-transparent text-secondary hover:text-primary'
              }`}
            >
              <Building2 className="w-4 h-4 text-muted" strokeWidth={1.5} />
              <span>Studio Profile</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'preferences'}
              onClick={() => setActiveTab('preferences')}
              className={`inline-flex items-center gap-2 pb-3 text-sm font-medium border-b-2 transition-colors duration-150 whitespace-nowrap ${
                activeTab === 'preferences'
                  ? 'border-accent text-primary'
                  : 'border-transparent text-secondary hover:text-primary'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 text-muted" strokeWidth={1.5} />
              <span>Preferences</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'account'}
              onClick={() => setActiveTab('account')}
              className={`inline-flex items-center gap-2 pb-3 text-sm font-medium border-b-2 transition-colors duration-150 whitespace-nowrap ${
                activeTab === 'account'
                  ? 'border-accent text-primary'
                  : 'border-transparent text-secondary hover:text-primary'
              }`}
            >
              <User className="w-4 h-4 text-muted" strokeWidth={1.5} />
              <span>Account</span>
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-6 space-y-6 bg-page/40">

      {activeTab === 'profile' ? (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-6 border-b border-hairline">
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
            <div className="w-24 h-24 rounded-xl bg-input border border-hairline-strong overflow-hidden flex items-center justify-center p-2 shrink-0">
              {form.logoDataUrl ? (
                <img
                  src={form.logoDataUrl}
                  alt="Studio Logo"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-lg"
                />
              ) : (
                <span className="font-display text-3xl font-medium text-accent-ink">
                  {(form.studioName || 'L').slice(0, 1).toUpperCase()}
                </span>
              )}
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-primary">Business Logo</p>
              <p className="text-xs text-muted">
                Upload a logo to show at the top of PDF quotes
              </p>
              <div className="flex items-center gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => logoInputRef.current?.click()}
                >
                  <Upload className="w-4 h-4 text-secondary" strokeWidth={1.5} />
                  <span>{form.logoDataUrl ? 'Replace Logo' : 'Upload Logo'}</span>
                </Button>
                {form.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, logoDataUrl: '' }))}
                    className="text-xs font-medium text-negative hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-secondary mb-2">
                Business Name
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.studioName}
                value={form.studioName}
                onChange={(e) => setForm((p) => ({ ...p, studioName: e.target.value }))}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-secondary mb-2">
                Short Subtitle
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.tagline}
                value={form.tagline}
                onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-secondary mb-2">
                Studio GSTIN
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.gstin}
                value={form.gstin}
                onChange={(e) =>
                  setForm((p) => ({ ...p, gstin: e.target.value.toUpperCase() }))
                }
                placeholder="27AABCU9603R1ZM"
                className={`${inputClass} font-mono-tabular`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-secondary mb-2">
                Contact Phone
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.phone}
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+91 98200 12345"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-secondary mb-2">
                Studio Email
              </label>
              <input
                type="email"
                maxLength={FIELD_LIMITS.email}
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-secondary mb-2">
                Shop / Office Address
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.address}
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                placeholder="14 Kala Ghoda, Fort, Mumbai 400001"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-medium text-secondary mb-2">
                Default GST Mode for New Quotes
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'CGST_SGST', label: 'CGST + SGST' },
                    { id: 'IGST', label: 'IGST' },
                    { id: 'NONE', label: 'No GST' },
                  ] as { id: GstMode; label: string }[]
                ).map((mode) => (
                  <Button
                    key={mode.id}
                    variant={form.defaultGstMode === mode.id ? 'primary' : 'secondary'}
                    size="md"
                    fullWidth
                    onClick={() => setForm((p) => ({ ...p, defaultGstMode: mode.id }))}
                  >
                    <span>{mode.label}</span>
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-secondary mb-2">
                Default GST Slab (%)
              </label>
              <div className="grid grid-cols-5 gap-2">
                {GST_RATE_PRESETS.map((rate) => (
                  <Button
                    key={rate}
                    variant={form.defaultGstPercent === rate ? 'primary' : 'secondary'}
                    size="md"
                    fullWidth
                    onClick={() => setForm((p) => ({ ...p, defaultGstPercent: rate }))}
                    contentClassName="font-mono-tabular px-2"
                  >
                    <span>{rate}%</span>
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-secondary mb-2">
                Default Terms & Conditions
              </label>
              <textarea
                rows={4}
                maxLength={FIELD_LIMITS.terms}
                value={form.defaultTerms}
                onChange={(e) => setForm((p) => ({ ...p, defaultTerms: e.target.value }))}
                className={`${inputClass} resize-none`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-secondary mb-2">
                Bank Account & UPI Details
              </label>
              <textarea
                rows={4}
                maxLength={FIELD_LIMITS.bankDetails}
                value={form.bankDetails}
                onChange={(e) => setForm((p) => ({ ...p, bankDetails: e.target.value }))}
                placeholder="Account Name, Bank, A/C No., IFSC Code, UPI ID"
                className={`${inputClass} resize-none`}
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSaving}
            >
              <Save className="w-4 h-4" strokeWidth={1.5} />
              <span>{isSaving ? 'Saving Profile' : 'Save Studio Profile'}</span>
            </Button>
          </div>
        </form>
      ) : activeTab === 'preferences' ? (
        <section className="space-y-8">
          {/* Theme Mode Selector */}
          <div className="space-y-4 pb-6 border-b border-hairline">
            <div>
              <h2 className="font-display text-2xl font-medium text-primary">
                Workspace Theme
              </h2>
              <p className="text-xs text-muted mt-1">
                Cobalt &amp; Ice Mist palette (60% canvas · 25% surfaces · 10% borders · 5% accent)
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" role="radiogroup" aria-label="Workspace theme">
              <button
                type="button"
                role="radio"
                aria-checked={themeMode === 'dark'}
                onClick={() => handleSelectTheme('dark')}
                className={`rounded-xl bg-card border p-4 text-left flex items-center justify-between gap-4 transition-[border-color,background-color] duration-150 ${
                  themeMode === 'dark'
                    ? 'border-accent bg-raised'
                    : 'border-hairline hover:border-hairline-strong'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-[#0b0e17] border border-[#0057ff] flex items-center justify-center shrink-0">
                    <Moon className="w-4 h-4 text-[#6ba1ff]" strokeWidth={1.5} />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-primary">Dark</p>
                    <p className="text-xs text-muted">
                      Obsidian midnight &amp; cobalt · #0B0E17 / #0057FF
                    </p>
                  </div>
                </div>
                {themeMode === 'dark' && (
                  <Check className="w-4 h-4 text-accent-ink shrink-0" strokeWidth={1.5} />
                )}
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={themeMode === 'light'}
                onClick={() => handleSelectTheme('light')}
                className={`rounded-xl bg-card border p-4 text-left flex items-center justify-between gap-4 transition-[border-color,background-color] duration-150 ${
                  themeMode === 'light'
                    ? 'border-accent bg-raised'
                    : 'border-hairline hover:border-hairline-strong'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-[#f2f5fb] border border-[#0057ff] flex items-center justify-center shrink-0">
                    <Sun className="w-4 h-4 text-[#0057ff]" strokeWidth={1.5} />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-primary">Light</p>
                    <p className="text-xs text-muted">
                      Ice mist &amp; cobalt blue · #F2F5FB / #0057FF
                    </p>
                  </div>
                </div>
                {themeMode === 'light' && (
                  <Check className="w-4 h-4 text-accent-ink shrink-0" strokeWidth={1.5} />
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-medium text-primary flex items-center gap-2">
                <Palette className="w-4 h-4 text-muted" strokeWidth={1.5} />
                <span>Workspace & PDF Accent Color</span>
              </h2>
              <p className="text-xs text-muted mt-1">
                Applies across buttons, active selections, and exported client PDF proposals
              </p>
            </div>

            {accentHex.toUpperCase() !== defaultAccentHex.toUpperCase() && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleSelectAccent(defaultAccentHex, defaultAccentName)}
              >
                <RotateCcw className="w-4 h-4 text-secondary" strokeWidth={1.5} />
                <span>Reset to {defaultAccentName}</span>
              </Button>
            )}
          </div>

          {/* Preset Accent Swatches */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {ACCENT_PRESETS.map((preset) => {
              const isSelected = accentHex.toUpperCase() === preset.hex.toUpperCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectAccent(preset.hex, preset.name)}
                  className={`rounded-xl bg-card border p-4 text-left flex items-center gap-3 transition-[border-color,background-color] duration-150 ${
                    isSelected
                      ? 'border-accent bg-raised'
                      : 'border-hairline hover:border-hairline-strong'
                  }`}
                >
                  <span
                    className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-white border border-hairline-strong"
                    style={{ backgroundColor: preset.hex }}
                  >
                    {isSelected && <Check className="w-4 h-4" strokeWidth={1.5} />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-primary truncate">
                      {preset.name}
                    </p>
                    <p className="text-xs font-mono-tabular text-muted">
                      {preset.hex}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Custom Color Picker + Hex Input */}
          <div className="rounded-xl bg-card border border-hairline p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <label className="relative cursor-pointer block">
                <input
                  type="color"
                  value={accentHex}
                  onChange={(e) => handleSelectAccent(e.target.value)}
                  aria-label="Pick custom accent color"
                  className="w-12 h-12 rounded-lg border border-hairline-strong cursor-pointer bg-input p-1"
                />
              </label>
              <div>
                <p className="text-sm font-medium text-primary">
                  Custom Brand Color
                </p>
                <p className="text-xs text-muted mt-1">
                  Pick a studio color or paste a 6-digit hex code
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label htmlFor="custom-accent-hex" className="text-xs font-medium text-secondary">
                Hex
              </label>
              <input
                id="custom-accent-hex"
                type="text"
                maxLength={7}
                value={hexInput}
                onChange={(e) => handleHexInputChange(e.target.value)}
                placeholder={defaultAccentHex}
                className="w-28 rounded-lg bg-input border border-hairline-strong px-3 py-2 text-xs font-mono-tabular font-medium text-primary focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          {/* Live Theme Preview Strip */}
          <div className="rounded-xl bg-card border border-hairline p-5 space-y-4">
            <p className="text-xs font-medium text-muted">
              Theme Preview
            </p>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-primary">
                  {form.studioName || 'Lumina Studio'} · Sample Total
                </p>
                <p className="font-mono-tabular text-[28px] leading-none font-medium text-accent-ink">
                  ₹1,48,500.00
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-lg bg-accent/15 border border-accent/40 text-accent-ink px-3 py-2 text-xs font-medium">
                  Accent Highlight
                </span>
                <Button variant="primary" size="md">
                  <span>Primary Action</span>
                </Button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="py-10 flex items-center justify-center">
          <Button
            variant="danger"
            size="lg"
            onClick={() => void onSignOut()}
          >
            <LogOut className="w-4 h-4" strokeWidth={1.5} />
            <span>Sign Out</span>
          </Button>
        </section>
      )}
        </div>
      </div>
    </div>
  );
};
