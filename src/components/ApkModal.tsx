import { useState } from 'react';
import { Check, Copy, Download, Play, X } from 'lucide-react';
import {
  BUILD_APK_WORKFLOW_YML,
  CAPACITOR_CONFIG_JSON,
  downloadTextFile,
} from '../data/apkKit';

interface ApkModalProps {
  open: boolean;
  onClose: () => void;
  onPlayNow: () => void;
}

export function ApkModal({ open, onClose, onPlayNow }: ApkModalProps) {
  const [tab, setTab] = useState<'workflow' | 'capacitor'>('workflow');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const activeContent = tab === 'workflow' ? BUILD_APK_WORKFLOW_YML : CAPACITOR_CONFIG_JSON;
  const activeFilename = tab === 'workflow' ? 'build-apk.yml' : 'capacitor.config.json';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apk-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#d9a84e]/35 bg-[#0e111a] shadow-2xl">
        <div className="flex items-start justify-between border-b border-white/10 px-6 py-5">
          <div>
            <p className="font-mono-tech text-xs tracking-[0.2em] text-[#d9a84e]">
              GitHub Actions APK Build Kit
            </p>
            <h3 id="apk-modal-title" className="font-display mt-1 text-2xl font-bold text-[#efe2c8]">
              Build Your Android APK on GitHub
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-2 text-[#efe2c8]/65 transition-colors hover:bg-white/5 hover:text-[#efe2c8]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 text-sm text-[#efe2c8]/80">
          <p className="mb-3 leading-relaxed">
            This browser container does not include Java JDK 17 or the Android SDK, so the raw{' '}
            <code className="font-mono-tech rounded bg-[#d9a84e]/10 px-1.5 py-0.5 text-[#f0ca7d]">
              haveli-1998.apk
            </code>{' '}
            file is compiled automatically in the cloud when you push this repository to GitHub.
          </p>

          <ol className="mb-5 list-decimal space-y-1.5 pl-5 text-[#efe2c8]/90">
            <li>
              Click the <strong>GitHub</strong> button in chat to export this full project (including{' '}
              <code className="font-mono-tech text-[#f0ca7d]">.github/workflows/build-apk.yml</code> and{' '}
              <code className="font-mono-tech text-[#f0ca7d]">capacitor.config.json</code>).
            </li>
            <li>
              Open your GitHub repository → <strong>Actions</strong> tab and wait ~3–4 minutes for the green build.
            </li>
            <li>
              Download <code className="font-mono-tech text-[#f0ca7d]">haveli-1998.apk</code> from{' '}
              <strong>Releases</strong> or <strong>Artifacts</strong> and install on Android 8.0+.
            </li>
          </ol>

          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-[#07080d] p-1">
              <button
                type="button"
                onClick={() => setTab('workflow')}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  tab === 'workflow'
                    ? 'bg-[#d9a84e]/20 text-[#f0ca7d]'
                    : 'text-[#efe2c8]/60 hover:text-[#efe2c8]'
                }`}
              >
                build-apk.yml
              </button>
              <button
                type="button"
                onClick={() => setTab('capacitor')}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  tab === 'capacitor'
                    ? 'bg-[#d9a84e]/20 text-[#f0ca7d]'
                    : 'text-[#efe2c8]/60 hover:text-[#efe2c8]'
                }`}
              >
                capacitor.config.json
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-[#efe2c8] transition-colors hover:border-[#d9a84e]/50 hover:text-[#f0ca7d]"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(activeFilename, activeContent)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#d9a84e]/40 bg-[#d9a84e]/10 px-3 py-1.5 text-xs font-medium text-[#f0ca7d] transition-colors hover:bg-[#d9a84e]/20"
              >
                <Download className="h-3.5 w-3.5" />
                Download {activeFilename}
              </button>
            </div>
          </div>

          <pre className="font-mono-tech max-h-52 overflow-auto rounded-lg border border-white/10 bg-[#07080d] p-3.5 text-xs leading-relaxed text-[#efe2c8]/85">
            {activeContent}
          </pre>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0a0c13] px-6 py-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onPlayNow();
            }}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#d9a84e] px-5 py-2.5 text-sm font-semibold text-[#150e05] transition-colors hover:bg-[#f0ca7d]"
          >
            <Play className="h-4 w-4 fill-current" />
            Play Live Game Now
          </button>
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium text-[#efe2c8]/80 transition-colors hover:border-white/30 hover:text-[#efe2c8]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
