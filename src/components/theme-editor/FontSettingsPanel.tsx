import { useState, useEffect } from 'react';
import { useFontSettings } from '@/contexts/FontSettingsContext';
import { adminApi, FontConfig } from '@/services/adminApi';
import EditorSection from './EditorSection';
import { Type, RotateCcw, Save, AlertCircle, Check } from 'lucide-react';

const GOOGLE_FONTS = [
  'Open Sans',
  'Inter',
  'Playfair Display',
  'PT Serif',
  'Cormorant',
  'Roboto',
  'Lato',
  'Montserrat',
  'Poppins',
  'Raleway',
  'Merriweather',
  'Source Sans 3',
  'Nunito',
  'Work Sans',
  'DM Sans',
  'Outfit',
  'Plus Jakarta Sans',
  'Crimson Text',
  'Libre Baskerville',
  'EB Garamond',
  'Lora',
  'Bitter',
  'Josefin Sans',
  'Quicksand',
  'Cabin',
  'Karla',
  'Rubik',
  'Manrope',
  'Space Grotesk',
  'Sora',
];

const FONT_WEIGHTS = [
  { value: '300', label: 'Light (300)' },
  { value: '400', label: 'Regular (400)' },
  { value: '500', label: 'Medium (500)' },
  { value: '600', label: 'Semi Bold (600)' },
  { value: '700', label: 'Bold (700)' },
  { value: '800', label: 'Extra Bold (800)' },
  { value: '900', label: 'Black (900)' },
];

const LETTER_SPACING_OPTIONS = [
  { value: '-0.05em', label: 'Tight (-0.05em)' },
  { value: '-0.025em', label: 'Slightly Tight (-0.025em)' },
  { value: '0', label: 'Normal (0)' },
  { value: '0.025em', label: 'Slightly Wide (0.025em)' },
  { value: '0.05em', label: 'Wide (0.05em)' },
  { value: '0.1em', label: 'Very Wide (0.1em)' },
];

const LINE_HEIGHT_OPTIONS = [
  { value: '1', label: 'Tight (1.0)' },
  { value: '1.1', label: 'Compact (1.1)' },
  { value: '1.2', label: 'Heading (1.2)' },
  { value: '1.3', label: 'Snug (1.3)' },
  { value: '1.4', label: 'Normal (1.4)' },
  { value: '1.5', label: 'Relaxed (1.5)' },
  { value: '1.6', label: 'Loose (1.6)' },
  { value: '1.75', label: 'Very Loose (1.75)' },
  { value: '2', label: 'Double (2.0)' },
];

function buildGoogleFontsUrl(config: FontConfig): string {
  const fonts = new Set([config.headingFont, config.bodyFont, config.accentFont]);
  const families = Array.from(fonts)
    .map((f) => `family=${f.replace(/ /g, '+')}:wght@300;400;500;600;700;800;900`)
    .join('&');
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}

interface SelectFieldProps {
  label: string;
  value: string;
  options: { value: string; label: string }[] | string[];
  onChange: (value: string) => void;
  previewFont?: boolean;
}

function SelectField({ label, value, options, onChange, previewFont }: SelectFieldProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white text-gray-900"
        style={previewFont ? { fontFamily: value } : undefined}
      >
        {options.map((opt) => {
          const val = typeof opt === 'string' ? opt : opt.value;
          const lbl = typeof opt === 'string' ? opt : opt.label;
          return (
            <option
              key={val}
              value={val}
              style={previewFont ? { fontFamily: val } : undefined}
            >
              {lbl}
            </option>
          );
        })}
      </select>
    </div>
  );
}

interface RangeFieldProps {
  label: string;
  value: string;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (value: string) => void;
}

function RangeField({ label, value, min, max, step, unit = '', onChange }: RangeFieldProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-sm font-medium text-gray-700">{label}</label>
        <span className="text-sm text-purple-600 font-mono">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={parseFloat(value)}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
      />
    </div>
  );
}

export default function FontSettingsPanel() {
  const { config: currentConfig, loading, error } = useFontSettings();
  const [config, setConfig] = useState<FontConfig>(currentConfig);
  const [savedConfig, setSavedConfig] = useState<FontConfig>(currentConfig);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const hasChanges = JSON.stringify(config) !== JSON.stringify(savedConfig);

  // Update local config when context changes
  useEffect(() => {
    setConfig(currentConfig);
    setSavedConfig(currentConfig);
  }, [currentConfig]);

  const updateConfig = (key: keyof FontConfig, value: string) => {
    setConfig((prev) => {
      const updated = { ...prev, [key]: value };
      // Auto-update Google Fonts URL when fonts change
      if (key === 'headingFont' || key === 'bodyFont' || key === 'accentFont') {
        updated.googleFontsUrl = buildGoogleFontsUrl(updated);
      }
      return updated;
    });
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setStatus(null);
      const response = await adminApi.updateFontSettings(config);
      if (response.data) {
        setSavedConfig(response.data);
        setConfig(response.data);
      }
      setStatus({ type: 'success', message: 'Font settings saved successfully' });
      setTimeout(() => setStatus(null), 3000);
    } catch (error) {
      console.error('Failed to save font settings:', error);
      setStatus({ type: 'error', message: 'Failed to save font settings' });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Are you sure you want to reset font settings to defaults?')) {
      return;
    }
    try {
      setSaving(true);
      setStatus(null);
      const response = await adminApi.resetFontSettings();
      if (response.data) {
        setConfig(response.data);
        setSavedConfig(response.data);
      }
      setStatus({
        type: 'success',
        message: 'Font settings reset to defaults',
      });
      setTimeout(() => setStatus(null), 3000);
    } catch (error) {
      console.error('Failed to reset font settings:', error);
      setStatus({
        type: 'error',
        message: 'Failed to reset font settings',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <EditorSection title="Font Settings" icon={<Type className="w-4 h-4" />}>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
        </div>
      </EditorSection>
    );
  }

  if (error) {
    return (
      <EditorSection title="Font Settings" icon={<Type className="w-4 h-4" />}>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-red-700">
            <AlertCircle className="w-4 h-4" />
            <span className="text-sm">Failed to load font settings</span>
          </div>
        </div>
      </EditorSection>
    );
  }

  const scale = parseFloat(config.scaleRatio);
  const base = parseFloat(config.baseFontSize);
  const sizes = {
    h1: (base * Math.pow(scale, 5)).toFixed(1),
    h2: (base * Math.pow(scale, 4)).toFixed(1),
    h3: (base * Math.pow(scale, 3)).toFixed(1),
    h4: (base * Math.pow(scale, 2)).toFixed(1),
    h5: (base * Math.pow(scale, 1)).toFixed(1),
    body: base.toFixed(1),
    small: (base * Math.pow(scale, -1)).toFixed(1),
  };

  return (
    <EditorSection title="Font Settings" icon={<Type className="w-4 h-4" />}>
      <div className="space-y-4">
        {/* Status message */}
        {status && (
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
              status.type === 'success'
                ? 'bg-green-50 text-green-700 border border-green-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            {status.type === 'success' ? (
              <Check className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span className="text-sm">{status.message}</span>
          </div>
        )}

        {/* Unsaved changes indicator */}
        {hasChanges && (
          <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg">
            <AlertCircle className="w-4 h-4" />
            <span className="text-sm">You have unsaved changes</span>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
            disabled={saving}
            className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 text-sm"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !hasChanges}
            className="flex items-center gap-2 px-3 py-1.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            <Save className="w-3 h-3" />
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>

        {/* Font Families */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">Font Families</h4>
          <div className="grid grid-cols-1 gap-3">
            <SelectField
              label="Heading Font"
              value={config.headingFont}
              options={GOOGLE_FONTS}
              onChange={(v) => updateConfig('headingFont', v)}
              previewFont
            />
            <SelectField
              label="Body Font"
              value={config.bodyFont}
              options={GOOGLE_FONTS}
              onChange={(v) => updateConfig('bodyFont', v)}
              previewFont
            />
            <SelectField
              label="Accent Font"
              value={config.accentFont}
              options={GOOGLE_FONTS}
              onChange={(v) => updateConfig('accentFont', v)}
              previewFont
            />
          </div>
        </div>

        {/* Font Weights */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">Font Weights</h4>
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Heading Weight"
              value={config.headingWeight}
              options={FONT_WEIGHTS}
              onChange={(v) => updateConfig('headingWeight', v)}
            />
            <SelectField
              label="Body Weight"
              value={config.bodyWeight}
              options={FONT_WEIGHTS}
              onChange={(v) => updateConfig('bodyWeight', v)}
            />
          </div>
        </div>

        {/* Spacing & Line Height */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">Spacing & Line Height</h4>
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Heading Letter Spacing"
              value={config.headingLetterSpacing}
              options={LETTER_SPACING_OPTIONS}
              onChange={(v) => updateConfig('headingLetterSpacing', v)}
            />
            <SelectField
              label="Body Letter Spacing"
              value={config.bodyLetterSpacing}
              options={LETTER_SPACING_OPTIONS}
              onChange={(v) => updateConfig('bodyLetterSpacing', v)}
            />
            <SelectField
              label="Heading Line Height"
              value={config.headingLineHeight}
              options={LINE_HEIGHT_OPTIONS}
              onChange={(v) => updateConfig('headingLineHeight', v)}
            />
            <SelectField
              label="Body Line Height"
              value={config.bodyLineHeight}
              options={LINE_HEIGHT_OPTIONS}
              onChange={(v) => updateConfig('bodyLineHeight', v)}
            />
          </div>
        </div>

        {/* Scale & Size */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">Size & Scale</h4>
          <div className="space-y-3">
            <RangeField
              label="Base Font Size"
              value={config.baseFontSize}
              min={12}
              max={24}
              step={1}
              unit="px"
              onChange={(v) => updateConfig('baseFontSize', v)}
            />
            <RangeField
              label="Scale Ratio"
              value={config.scaleRatio}
              min={1.1}
              max={1.5}
              step={0.05}
              onChange={(v) => updateConfig('scaleRatio', v)}
            />
            {/* Computed sizes display */}
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs font-medium text-gray-500 uppercase mb-2">
                Computed Sizes
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <span className="text-gray-600">H1:</span>
                <span className="font-mono text-gray-900">{sizes.h1}px</span>
                <span className="text-gray-600">H2:</span>
                <span className="font-mono text-gray-900">{sizes.h2}px</span>
                <span className="text-gray-600">H3:</span>
                <span className="font-mono text-gray-900">{sizes.h3}px</span>
                <span className="text-gray-600">H4:</span>
                <span className="font-mono text-gray-900">{sizes.h4}px</span>
                <span className="text-gray-600">H5:</span>
                <span className="font-mono text-gray-900">{sizes.h5}px</span>
                <span className="text-gray-600">Body:</span>
                <span className="font-mono text-gray-900">{sizes.body}px</span>
                <span className="text-gray-600">Small:</span>
                <span className="font-mono text-gray-900">{sizes.small}px</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </EditorSection>
  );
}
