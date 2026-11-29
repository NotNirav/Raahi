'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff } from 'lucide-react';
import { usePersona } from '@/context/PersonaContext';
import type { LanguageCode } from '@/types/raahi';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

const SPEECH_LOCALE: Record<LanguageCode, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
};

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Unable to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export interface VoiceInputButtonProps {
  onTranscript: (text: string) => void;
  disabled?: boolean;
  className?: string;
  size?: 'sm' | 'md';
}

export function VoiceInputButton({
  onTranscript,
  disabled = false,
  className = '',
  size = 'md',
}: VoiceInputButtonProps) {
  const { lang, t } = usePersona();
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const autoStopTimerRef = useRef<number | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  const langRef = useRef(lang);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  const cleanupMedia = () => {
    if (autoStopTimerRef.current !== null) {
      window.clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
    mediaRecorderRef.current = null;
    audioChunksRef.current = [];
  };

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors
      }
      recognitionRef.current = null;
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // Ignore cleanup errors
      }
      cleanupMedia();
    };
  }, []);

  const startMediaFallback = async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setStatusMessage('Voice recording is not supported in this browser; please type instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaStreamRef.current = stream;
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        cleanupMedia();
        setIsListening(false);

        if (blob.size < 400) {
          setStatusMessage('No speech detected. Please speak closer or type.');
          return;
        }

        void (async () => {
          setIsTranscribing(true);
          setStatusMessage('Transcribing voice note…');
          try {
            const base64 = await blobToBase64(blob);
            const res = await fetch('/api/ai/transcribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                audio: base64,
                mimeType,
                lang: langRef.current,
              }),
            });
            if (!res.ok) {
              setStatusMessage('Voice transcription unavailable right now; please type instead.');
              return;
            }
            const data = (await res.json()) as { text?: string };
            const text = (data.text ?? '').trim();
            if (text) {
              onTranscriptRef.current(text);
              setStatusMessage(null);
            } else {
              setStatusMessage('No speech detected. Please try again or type.');
            }
          } catch {
            setStatusMessage('Could not transcribe voice note; please type instead.');
          } finally {
            setIsTranscribing(false);
          }
        })();
      };

      recorder.start();
      setIsListening(true);
      setStatusMessage('Listening… click Stop when done (max 15s).');
      autoStopTimerRef.current = window.setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
      }, 15000);
    } catch {
      cleanupMedia();
      setIsListening(false);
      setStatusMessage('Microphone permission denied or unavailable; please type instead.');
    }
  };

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
    recognitionRef.current = null;

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      return;
    }

    setIsListening(false);
  };

  const handleToggle = () => {
    if (disabled || isTranscribing) return;
    setStatusMessage(null);

    if (isListening) {
      stopListening();
      return;
    }

    if (typeof window === 'undefined') {
      setStatusMessage('Voice input is only available in the browser.');
      return;
    }

    const speechWindow = window as unknown as WindowWithSpeech;
    const RecognitionCtor =
      speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;

    if (!RecognitionCtor) {
      void startMediaFallback();
      return;
    }

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = SPEECH_LOCALE[lang] ?? 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = false;

      let gotResult = false;
      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        const chunks: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          const item = event.results[i];
          if (item && item.length > 0 && item[0]?.transcript) {
            chunks.push(item[0].transcript);
          }
        }
        const transcript = chunks.join(' ').trim();
        if (transcript) {
          gotResult = true;
          onTranscriptRef.current(transcript);
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        recognitionRef.current = null;
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setStatusMessage('Microphone permission denied; please type instead.');
        } else if (event.error === 'no-speech' && gotResult) {
          setStatusMessage(null);
        } else {
          // Brave / Electron / browsers without cloud speech service hit 'network' or 'service-not-allowed'
          void startMediaFallback();
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      void startMediaFallback();
    }
  };

  const sizeClasses =
    size === 'sm'
      ? 'px-2.5 py-1.5 text-xs min-h-[34px]'
      : 'px-3 py-2 text-xs sm:text-sm min-h-[40px]';

  return (
    <div className={`inline-flex flex-col items-start gap-1 ${className}`}>
      <button
        type="button"
        data-testid="voice-input-button"
        onClick={handleToggle}
        disabled={disabled || isTranscribing}
        aria-pressed={isListening}
        title={`${t('hub.voiceStart')} (${SPEECH_LOCALE[lang]})`}
        className={`inline-flex items-center gap-1.5 rounded-xl border font-semibold transition-colors cursor-pointer disabled:opacity-50 ${sizeClasses} ${
          isListening
            ? 'bg-[#DC2626] text-white border-[#DC2626] animate-pulse'
            : 'bg-[#FFF5EF] text-[#9D174D] border-[#F3E4DC] hover:bg-rose-50'
        }`}
      >
        {isTranscribing ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : isListening ? (
          <MicOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span>
          {isTranscribing
            ? 'Transcribing…'
            : isListening
              ? t('hub.voiceStop')
              : t('hub.voiceStart')}
        </span>
      </button>
      {statusMessage && (
        <p className="text-[11px] text-[#6B5B65]" role="status">
          {statusMessage}
        </p>
      )}
    </div>
  );
}

export default VoiceInputButton;
