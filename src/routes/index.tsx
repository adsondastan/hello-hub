import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AudioLines, ArrowDownToLine, Check, Clipboard, Mic, MicOff, Monitor, RotateCcw, Sparkles, Volume2, Waves } from "lucide-react";

type SpeechAlternative = { transcript: string };
type SpeechResult = { 0: SpeechAlternative; isFinal: boolean };
type SpeechEvent = { resultIndex: number; results: ArrayLike<SpeechResult> };
type SpeechErrorEvent = { error: string };
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
declare global {
  interface Window {
    adsonAI?: {
      onGlobalHotkey: (callback: () => void) => () => void;
      pasteIntoPreviousWindow: (text: string) => Promise<boolean>;
      getShortcutStatus: () => Promise<boolean>;
    };
  }
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

export const Route = createFileRoute("/")({ component: AdsonAI });

function AdsonAI() {
  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  const [listening, setListening] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState(false);
  const [desktopReady, setDesktopReady] = useState(false);
  const [error, setError] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const unsubscribe = window.adsonAI?.onGlobalHotkey(() => document.querySelector<HTMLButtonElement>(".mic-button")?.click());
    window.adsonAI?.getShortcutStatus().then(setDesktopReady).catch(() => setDesktopReady(false));
    return () => { unsubscribe?.(); recognitionRef.current?.abort(); };
  }, []);

  const startListening = () => {
    const speechWindow = window as SpeechWindow;
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Este navegador não suporta reconhecimento de voz. Abra o ADSON AI no Google Chrome ou Microsoft Edge.");
      return;
    }
    setError("");
    const recognition = new SpeechRecognition();
    recognition.lang = "pt-PT"; // Better browser coverage for Mozambican Portuguese than the rarely-listed pt-MZ locale.
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let finalText = "";
      let temporaryText = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const part = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += part;
        else temporaryText += part;
      }
      if (finalText) setText((current) => current ? current + " " + finalText.trim() : finalText.trim());
      setInterim(temporaryText);
    };
    recognition.onerror = (event) => {
      setError(event.error === "not-allowed" ? "Permita o acesso ao microfone nas definições do navegador." : "Ocorreu um problema no reconhecimento. Tente novamente.");
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
      setInterim("");
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setError("Não foi possível iniciar o microfone. Aguarde um momento e tente novamente.");
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const pasteIntoWindows = async () => {
    if (!text.trim() || !window.adsonAI) return;
    try {
      await window.adsonAI.pasteIntoPreviousWindow(text.trim());
      setPasted(true);
      window.setTimeout(() => setPasted(false), 2200);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível inserir o texto na janela anterior.");
    }
  };

  const copyText = async () => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Não foi possível copiar. Verifique as permissões do navegador.");
    }
  };

  return (
    <main className="adson-shell">
      <aside className="adson-sidebar">
        <div className="brand-lockup">
          <div className="brand-mark"><AudioLines size={23} /></div>
          <div><strong>ADSON <span>AI</span></strong><small>ASSISTENTE DE VOZ</small></div>
        </div>
        <div className="side-label">ESPAÇO DE TRABALHO</div>
        <div className="side-active"><Waves size={18} /> Transcrição directa</div>
        <div className="side-muted"><Monitor size={18} /> Integração Windows <em>{desktopReady ? "Activa" : "Web"}</em></div>
        <div className="sidebar-bottom">
          <div className="profile-avatar">A</div>
          <div><strong>Adson</strong><small>Plano pessoal</small></div>
          <span className="online-dot" />
        </div>
      </aside>

      <section className="adson-main">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> <strong>Voz para texto</strong></div>
          <div className="secure-label"><span /> {desktopReady ? "ATALHO CTRL + SHIFT + ESPAÇO" : "MICROFONE SOB O SEU CONTROLO"}</div>
        </header>

        <div className="workspace">
          <div className="intro">
            <div className="eyebrow"><Sparkles size={14} /> SIMPLES. RÁPIDO. DIRECTO.</div>
            <h1>Fale. O ADSON AI <span>escreve.</span></h1>
            <p>Transforme a sua voz em texto, em português. Sem reformular as suas palavras — apenas transcrição directa.</p>
          </div>

          <section className="recorder-card">
            <div className="card-topline">
              <div><span className="live-indicator" /> <strong>{listening ? "A ouvir a sua voz" : "Pronto para ouvir"}</strong></div>
              <span className="language-tag">PORTUGUÊS · MOZ</span>
            </div>
            <div className={`mic-orbit ${listening ? "is-listening" : ""}`}>
              <div className="orbit-ring ring-one" /><div className="orbit-ring ring-two" />
              <button className="mic-button" onClick={listening ? stopListening : startListening} aria-label={listening ? "Parar gravação" : "Começar a falar"}>
                {listening ? <MicOff size={31} /> : <Mic size={31} />}
              </button>
            </div>
            <h2>{listening ? "Estou a ouvir..." : "Toque para começar a falar"}</h2>
            <p className="record-hint">{listening ? "Fale naturalmente. Toque no botão para terminar." : "Clique no microfone e diga o que pretende escrever."}</p>
            {error && <div className="error-message" role="alert">{error}</div>}
            <div className="record-footer"><span><span className="permission-dot" /> Microfone activado apenas quando solicitado</span><span>Modo directo</span></div>
          </section>

          <section className="transcript-card">
            <div className="transcript-heading">
              <div><h3>O seu texto</h3><p>A transcrição aparece aqui em tempo real.</p></div>
              <button className="clear-button" onClick={() => { setText(""); setInterim(""); setError(""); }} disabled={!text && !interim}><RotateCcw size={15} /> Limpar</button>
            </div>
            <div className="text-area-wrap">
              <textarea value={text} onChange={(event) => setText(event.target.value)} placeholder="O texto que disser vai aparecer aqui..." aria-label="Texto transcrito" />
              {interim && <div className="interim-text">{interim}</div>}
            </div>
            <div className="transcript-actions">
              <span>{text.trim() ? text.trim().split(/\s+/).length : 0} palavras</span>
              <div className="action-buttons">{window.adsonAI && <button className="paste-button" onClick={pasteIntoWindows} disabled={!text.trim()}>{pasted ? <Check size={16} /> : <ArrowDownToLine size={16} />}{pasted ? "Enviado!" : "Enviar para janela anterior"}</button>}<button className="copy-button" onClick={copyText} disabled={!text.trim()}>{copied ? <Check size={16} /> : <Clipboard size={16} />}{copied ? "Copiado!" : "Copiar texto"}</button></div>
            </div>
          </section>

          <div className="info-note"><Volume2 size={17} /><p><strong>{desktopReady ? "Atalho global disponível:" : "Versão web:"}</strong> {desktopReady ? "Ctrl + Shift + Espaço activa o ADSON AI. Depois de ditar, use “Enviar para janela anterior” para inserir o texto na aplicação que estava a utilizar." : "Fale no microfone e copie o texto. Na aplicação desktop Windows, o atalho global e a inserção na janela anterior ficam disponíveis."}</p></div>
          <footer className="page-footer">ADSON AI <span>•</span> Feito para facilitar o seu dia.</footer>
        </div>
      </section>
    </main>
  );
}
