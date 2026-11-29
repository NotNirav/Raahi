'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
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
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors
      }
      recognitionRef.current = null;
    };
  }, []);

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
    recognitionRef.current = null;
    setIsListening(false);
  };

  const handleToggle = () => {
    if (disabled) return;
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
      setStatusMessage('Voice input is not supported in this browser; please type instead.');
      return;
    }

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = SPEECH_LOCALE[lang] ?? 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = false;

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
          onTranscriptRef.current(transcript);
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setStatusMessage('Microphone permission denied; please type instead.');
        } else if (event.error === 'no-speech') {
          setStatusMessage('No speech detected. Please try again or type.');
        } else {
          setStatusMessage('Voice capture unavailable right now; please type instead.');
        }
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      recognitionRef.current = null;
      setStatusMessage('Could not start voice input; please type instead.');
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
        disabled={disabled}
        aria-pressed={isListening}
        title={`${t('hub.voiceStart')} (${SPEECH_LOCALE[lang]})`}
        className={`inline-flex items-center gap-1.5 rounded-xl border font-semibold transition-colors cursor-pointer disabled:opacity-50 ${sizeClasses} ${
          isListening
            ? 'bg-[#DC2626] text-white border-[#DC2626] animate-pulse'
            : 'bg-[#FFF5EF] text-[#9D174D] border-[#F3E4DC] hover:bg-rose-50'
        }`}
      >
        {isListening ? (
          <MicOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span>{isListening ? t('hub.voiceStop') : t('hub.voiceStart')}</span>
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
