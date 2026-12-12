import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "../../components/toast/toastStore";

// Voice input with the Web Speech API (Chrome, Edge, Safari; not Firefox). The mic button is
// hidden where it isn't available. Not in TypeScript's DOM types, hence the declarations.

interface SpeechResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { resultIndex: number; results: ArrayLike<SpeechResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type SpeechRecognitionClass = new () => SpeechRecognitionLike;

const Recognition: SpeechRecognitionClass | undefined =
  typeof window === "undefined"
    ? undefined
    : ((window as unknown as { SpeechRecognition?: SpeechRecognitionClass }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: SpeechRecognitionClass }).webkitSpeechRecognition);

export const speechSupported = Recognition !== undefined;

/**
 * Dictation into the message box. `onText` gets what's been heard so far in this session (final
 * words plus the current guess) every time it changes.
 */
export function useSpeech(onText: (heard: string) => void) {
  const [listening, setListening] = useState(false);
  const recognition = useRef<SpeechRecognitionLike | null>(null);
  const latest = useRef(onText);
  useLayoutEffect(() => {
    latest.current = onText;
  });

  const stop = useCallback(() => recognition.current?.stop(), []);

  const start = useCallback(() => {
    if (!Recognition || recognition.current) return;
    const r = new Recognition();
    r.lang = "en-IN";
    r.continuous = false;
    r.interimResults = true;
    let final = "";
    r.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]!;
        if (result.isFinal) final += result[0].transcript;
        else interim += result[0].transcript;
      }
      latest.current((final + interim).trim());
    };
    r.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        toast.error("Zesto can't use the microphone. Allow it in your browser's site settings.");
      } else if (event.error !== "no-speech" && event.error !== "aborted") {
        toast.error("Didn't catch that. Try again, or type your question.");
      }
    };
    r.onend = () => {
      recognition.current = null;
      setListening(false);
    };
    recognition.current = r;
    setListening(true);
    r.start();
  }, []);

  useEffect(() => () => recognition.current?.abort(), []);

  return { supported: speechSupported, listening, start, stop };
}
