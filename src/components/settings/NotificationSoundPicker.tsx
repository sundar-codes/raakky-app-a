import React, { useRef } from 'react';
import { Check, Loader2, Music, Play, Square, Trash2, Upload, Volume2 } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useNotification } from '../../contexts/NotificationContext';
import { BUILTIN_NOTIFICATION_SOUNDS, DEFAULT_SOUND_ID } from '../../services/notificationSounds';

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const NotificationSoundPicker: React.FC = () => {
  const { language, t } = useLanguage();
  const {
    prefs,
    updatePrefs,
    playNewOrderSound,
    stopNotificationSound,
    customSounds,
    isUploadingCustomSound,
    uploadCustomAudio,
    removeCustomAudio,
    addToast,
  } = useNotification();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeSoundId = prefs.soundId || DEFAULT_SOUND_ID;

  const handleSelectSound = (soundId: string) => {
    updatePrefs({ soundId });
    playNewOrderSound(true, soundId);
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const saved = await uploadCustomAudio(file);
      playNewOrderSound(true, saved.id);
      addToast(
        'success',
        'Custom sound saved',
        'தனிப்பயன் ஒலி சேமிக்கப்பட்டது',
        `${saved.name} is saved in this browser and set as active.`,
        `${saved.name} இந்த உலாவியில் சேமிக்கப்பட்டு தேர்ந்தெடுக்கப்பட்டது.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save audio file.';
      addToast(
        'error',
        'Audio upload failed',
        'ஒலி பதிவேற்றம் தோல்வியடைந்தது',
        msg,
        msg
      );
    } finally {
      event.target.value = '';
    }
  };

  const handleDeleteCustom = async (id: string, name: string) => {
    try {
      await removeCustomAudio(id);
      addToast(
        'info',
        'Custom sound removed',
        'தனிப்பயன் ஒலி நீக்கப்பட்டது',
        `${name} was removed from browser storage.`,
        `${name} உலாவி சேமிப்பகத்திலிருந்து நீக்கப்பட்டது.`
      );
    } catch {
      addToast(
        'error',
        'Could not remove audio',
        'ஒலியை நீக்க முடியவில்லை',
        'Please try again.',
        'மீண்டும் முயற்சிக்கவும்.'
      );
    }
  };

  return (
    <div className="pt-3 border-t border-line space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <Music className="w-5 h-5 text-raakky-red mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-bold text-ink-primary">{t.notificationAudioTitle}</p>
            <p className="text-xs text-ink-muted">{t.notificationAudioHelp}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={stopNotificationSound}
            title={language === 'ta' ? 'ஒலியை நிறுத்து' : 'Stop preview sound'}
            className="min-h-[34px] px-2.5 py-1 rounded-xl border border-line bg-surface-subtle hover:bg-line text-ink-secondary text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <Square className="w-3.5 h-3.5" />
            <span>{language === 'ta' ? 'நிறுத்து' : 'Stop'}</span>
          </button>

          <button
            type="button"
            disabled={isUploadingCustomSound}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[34px] px-3 py-1.5 rounded-xl bg-raakky-red text-white hover:opacity-95 disabled:opacity-60 text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            {isUploadingCustomSound ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>{t.uploadCustomAudio}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.webm,.flac"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>

      {/* Built-in Sound Presets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup" aria-label={t.notificationAudioTitle}>
        {BUILTIN_NOTIFICATION_SOUNDS.map((preset) => {
          const isSelected = activeSoundId === preset.id;
          return (
            <div
              key={preset.id}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition ${
                isSelected
                  ? 'border-raakky-red bg-raakky-red/5'
                  : 'border-line bg-surface-subtle/60 hover:bg-surface-subtle'
              }`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleSelectSound(preset.id)}
                className="flex-1 min-w-0 text-left flex items-center gap-2.5"
              >
                <span
                  className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'border-raakky-red bg-raakky-red text-white'
                      : 'border-line-strong bg-white dark:bg-surface-card'
                  }`}
                >
                  {isSelected && <Check className="w-2.5 h-2.5" />}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-ink-primary truncate">
                      {language === 'ta' ? preset.labelTa : preset.labelEn}
                    </span>
                    {isSelected && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-raakky-red/10 text-raakky-red shrink-0">
                        {language === 'ta' ? 'தேர்ந்தெடுக்கப்பட்டது' : 'Active'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-ink-muted truncate">
                    {language === 'ta' ? preset.descTa : preset.descEn}
                  </p>
                </div>
              </button>

              <button
                type="button"
                aria-label={`Play ${preset.labelEn}`}
                onClick={() => playNewOrderSound(true, preset.id)}
                className="w-8 h-8 rounded-lg border border-line bg-surface-card hover:bg-line text-ink-primary flex items-center justify-center shrink-0 transition"
              >
                <Play className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Custom Uploaded Audios (Browser Storage) */}
      <div className="rounded-xl border border-line bg-surface-subtle/50 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Volume2 className="w-4 h-4 text-ink-secondary" />
            <span className="text-xs font-bold text-ink-primary">
              {language === 'ta' ? 'உங்கள் தனிப்பயன் ஒலிகள்' : 'Your Custom Audio'}
            </span>
            {customSounds.length > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-raakky-green/15 text-raakky-green">
                {customSounds.length}
              </span>
            )}
          </div>
          <span className="text-[11px] text-ink-muted">{t.customAudioHint}</span>
        </div>

        {customSounds.length > 0 && (
          <div className="space-y-1.5">
            {customSounds.map((item) => {
              const isSelected = activeSoundId === item.id;
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition ${
                    isSelected
                      ? 'border-raakky-red bg-raakky-red/5'
                      : 'border-line bg-surface-card'
                  }`}
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectSound(item.id)}
                    className="flex-1 min-w-0 text-left flex items-center gap-2.5"
                  >
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'border-raakky-red bg-raakky-red text-white'
                          : 'border-line-strong bg-white dark:bg-surface-card'
                      }`}
                    >
                      {isSelected && <Check className="w-2.5 h-2.5" />}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-ink-primary truncate">{item.name}</span>
                        {isSelected && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-raakky-red/10 text-raakky-red shrink-0">
                            {language === 'ta' ? 'தேர்ந்தெடுக்கப்பட்டது' : 'Active'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-ink-muted">
                        {formatBytes(item.size)} · {language === 'ta' ? 'உலாவியில் சேமிக்கப்பட்டது' : 'Saved in browser'}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Play ${item.name}`}
                      onClick={() => playNewOrderSound(true, item.id)}
                      className="w-8 h-8 rounded-lg border border-line bg-surface-subtle hover:bg-line text-ink-primary flex items-center justify-center transition"
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${item.name}`}
                      onClick={() => handleDeleteCustom(item.id, item.name)}
                      className="w-8 h-8 rounded-lg border border-line bg-surface-subtle hover:bg-red-50 dark:hover:bg-red-950/30 text-ink-muted hover:text-red-600 flex items-center justify-center transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
