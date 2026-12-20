import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ImagePlus,
  Link2,
  Lock,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { CyberCategory, CyberExample, InputMethod } from '../types/cyber';
import { SafeLinkAiButton } from '../components/SafeLinkAiButton';

interface AnalyzePageProps {
  categories: CyberCategory[];
  selectedCategory: CyberCategory;
  initialMethod: InputMethod;
  example: CyberExample | null;
  errorMessage: string | null;
  onChangeCategory: (category: CyberCategory) => void;
  onBackToCategories: () => void;
  onStartAnalysis: (payload: {
    method: InputMethod;
    category: CyberCategory;
    text?: string;
    url?: string;
    file?: File;
  }) => void;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = ['image/png', 'image/jpeg', 'image/jpg'];

export function AnalyzePage({
  categories,
  selectedCategory,
  initialMethod,
  example,
  errorMessage,
  onChangeCategory,
  onBackToCategories,
  onStartAnalysis,
}: AnalyzePageProps) {
  const [method, setMethod] = useState<InputMethod>(initialMethod);
  const [textInput, setTextInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setMethod(initialMethod);
  }, [initialMethod]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFilePick = (file: File | undefined) => {
    setLocalError(null);
    if (!file) return;
    if (!ALLOWED_MIME.includes(file.type)) {
      setLocalError('Unsupported file format. Please upload a PNG, JPG, or JPEG screenshot.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setLocalError('Screenshot exceeds the 5 MB limit. Please upload a smaller image.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFilePick(e.target.files?.[0]);
  };

  const clearScreenshot = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleLoadSample = () => {
    setLocalError(null);
    if (method === 'url') {
      setUrlInput(example?.sampleUrl || 'http://secure-verify-account-check.xyz/login');
    } else if (method === 'text') {
      setTextInput(
        example?.sampleMessage ||
          'ALERT: Your bank account will be suspended within 2 hours. Share OTP or verify immediately at http://verify-bank-kyc.xyz'
      );
    }
  };

  const handleSubmit = () => {
    setLocalError(null);
    if (method === 'screenshot') {
      if (!selectedFile) {
        setLocalError('Please select a PNG or JPG screenshot before starting analysis.');
        return;
      }
      onStartAnalysis({ method: 'screenshot', category: selectedCategory, file: selectedFile });
      return;
    }

    if (method === 'text') {
      const cleaned = textInput.trim();
      if (cleaned.length < 5) {
        setLocalError('Please paste at least 5 characters of suspicious text.');
        return;
      }
      onStartAnalysis({ method: 'text', category: selectedCategory, text: cleaned });
      return;
    }

    const cleanedUrl = urlInput.trim();
    if (!cleanedUrl) {
      setLocalError('Please enter a suspicious website link to inspect.');
      return;
    }
    onStartAnalysis({ method: 'url', category: selectedCategory, url: cleanedUrl });
  };

  const inputSummary =
    method === 'screenshot'
      ? selectedFile
        ? `${selectedFile.name} (${Math.round(selectedFile.size / 1024)} KB)`
        : 'No screenshot selected yet'
      : method === 'text'
      ? textInput.trim()
        ? `${textInput.trim().length} characters pasted`
        : 'No message text pasted yet'
      : urlInput.trim()
      ? urlInput.trim()
      : 'No URL entered yet';

  const checkerTitle =
    method === 'url'
      ? 'LINK SAFETY CHECKER'
      : method === 'screenshot'
      ? 'IMAGE SAFETY CHECKER'
      : 'MESSAGE SAFETY CHECKER';

  return (
    <div className="relative z-10 mx-auto max-w-[1100px] px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToCategories}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-cyan-300 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse Threat Categories
        </button>

        <div className="flex items-center gap-2">
          <label htmlFor="analyze-cat-select" className="text-xs text-slate-400">
            Selected Category:
          </label>
          <select
            id="analyze-cat-select"
            value={selectedCategory.id}
            onChange={(e) => {
              const match = categories.find((c) => c.id === e.target.value);
              if (match) onChangeCategory(match);
            }}
            className="rounded-lg border border-cyan-500/30 bg-[#0D1B2A] px-3 py-1.5 text-sm font-medium text-cyan-200 focus:border-cyan-400 focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mt-6"
      >
        <p className="text-sm font-medium text-cyan-300">
          Category: {selectedCategory.name}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
          {checkerTitle}
        </h1>
        <p className="mt-2 text-sm text-slate-300 sm:text-base">
          Choose a safety checker below. Submitted links are never opened automatically, and API
          unavailability is reported honestly rather than showing a false SAFE verdict.
        </p>

        {/* Input Method Tabs */}
        <div
          role="tablist"
          aria-label="Safety checker mode"
          className="mt-8 grid grid-cols-1 gap-2 rounded-xl border border-slate-800 bg-[#0D1B2A]/90 p-1.5 sm:grid-cols-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={method === 'url'}
            onClick={() => {
              setLocalError(null);
              setMethod('url');
            }}
            className={`flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
              method === 'url'
                ? 'bg-cyan-400 text-[#07111F] shadow-sm'
                : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
            }`}
          >
            <Link2 className="h-4 w-4" />
            Link Safety Checker
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={method === 'text'}
            onClick={() => {
              setLocalError(null);
              setMethod('text');
            }}
            className={`flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
              method === 'text'
                ? 'bg-cyan-400 text-[#07111F] shadow-sm'
                : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
            }`}
          >
            <MessageSquareText className="h-4 w-4" />
            Message Safety Checker
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={method === 'screenshot'}
            onClick={() => {
              setLocalError(null);
              setMethod('screenshot');
            }}
            className={`flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
              method === 'screenshot'
                ? 'bg-cyan-400 text-[#07111F] shadow-sm'
                : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
            }`}
          >
            <ImagePlus className="h-4 w-4" />
            Image Safety Checker
          </button>
        </div>

        {/* Active Submission Workspace */}
        <div className="cyber-glass mt-6 rounded-2xl p-6 sm:p-8">
          {method === 'url' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold text-white">
                    Paste Website URL to Inspect
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Checked against Google Safe Browsing, VirusTotal, AI phishing cues, and local domain rules. Never opened automatically.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="rounded-lg border border-cyan-400/30 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-400/10 cursor-pointer"
                >
                  Load Simulated Phishing URL
                </button>
              </div>

              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                maxLength={2048}
                placeholder="https://example-suspicious-link.xyz/verify"
                className="mt-4 w-full rounded-xl border border-slate-700 bg-[#07111F]/90 px-4 py-3.5 font-mono text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          )}

          {method === 'text' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold text-white">
                    Paste Suspicious SMS, WhatsApp, or Email
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Screens for fake job offers, lottery scams, banking fraud, OTP/UPI scams, phishing, and fake customer-care messages.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="rounded-lg border border-cyan-400/30 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-400/10 cursor-pointer"
                >
                  Load Fictional Simulation Text
                </button>
              </div>

              <textarea
                rows={7}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                maxLength={5000}
                placeholder="Paste your suspicious SMS, WhatsApp message, email or other suspicious content here..."
                className="mt-4 w-full rounded-xl border border-slate-700 bg-[#07111F]/90 p-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                <span>Do not paste your own passwords, OTPs, or banking PINs</span>
                <span className="font-mono tabular-nums">{textInput.length} / 5000</span>
              </div>
            </div>
          )}

          {method === 'screenshot' && (
            <div>
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  Upload Screenshot or Image
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Accepts JPG, JPEG, and PNG up to 5 MB. OCR extracts text while AI inspects the image visually in memory only.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/jpg"
                onChange={handleFileInputChange}
                className="hidden"
              />

              {!previewUrl ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-5 flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-cyan-400/35 bg-[#07111F]/70 px-6 py-12 text-center transition-colors hover:border-cyan-400/70 hover:bg-cyan-400/5 cursor-pointer"
                >
                  <ImagePlus className="h-10 w-10 text-cyan-300" />
                  <p className="mt-3 text-sm font-semibold text-white">
                    Click to select a screenshot (JPG, JPEG, PNG)
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Extracts text with OCR and runs AI threat analysis
                  </p>
                </button>
              ) : (
                <div className="mt-5 space-y-4">
                  <div className="overflow-hidden rounded-xl border border-slate-700 bg-[#07111F] p-3">
                    <img
                      src={previewUrl}
                      alt="Uploaded suspicious screenshot preview"
                      className="mx-auto max-h-80 rounded-lg object-contain"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-mono text-slate-300">
                      {selectedFile?.name} · {Math.round((selectedFile?.size || 0) / 1024)} KB
                    </p>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-white cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Replace Image
                      </button>
                      <button
                        type="button"
                        onClick={clearScreenshot}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {(localError || errorMessage) && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{localError || errorMessage}</span>
            </div>
          )}

          {/* Pre-Analysis Summary & Consent */}
          <div className="mt-6 rounded-xl border border-slate-800 bg-[#07111F]/80 p-4">
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
              <div>
                <span className="text-slate-400">Threat Category</span>
                <p className="mt-0.5 font-semibold text-white">{selectedCategory.name}</p>
              </div>
              <div>
                <span className="text-slate-400">Checker Mode</span>
                <p className="mt-0.5 font-semibold text-cyan-300">
                  {method === 'url' ? 'Link Safety' : method === 'screenshot' ? 'Image Safety' : 'Message Safety'}
                </p>
              </div>
              <div>
                <span className="text-slate-400">Content Summary</span>
                <p className="mt-0.5 truncate font-mono text-slate-200">{inputSummary}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 border-t border-slate-800 pt-3 text-xs text-slate-400">
              <Lock className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
              <span>
                By starting analysis, you confirm this submission does not contain sensitive personal passwords or private banking credentials.
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <SafeLinkAiButton variant="secondary" />
            <button
              type="button"
              onClick={handleSubmit}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-7 py-3.5 text-sm font-bold text-[#07111F] transition-all hover:bg-cyan-300 hover:shadow-[0_0_24px_rgba(0,229,255,0.4)] cursor-pointer"
            >
              <ShieldCheck className="h-5 w-5" />
              START THREAT ANALYSIS
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
