import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Sparkles } from 'lucide-react';
import { ChatMessage } from '../../types/recruitment';
import { apiClient } from '../../services/apiClient';

interface RecruiterAssistantProps {
  onShortlistTop?: () => void;
  onScheduleApproved?: () => void;
  onNotify: (msg: string) => void;
}

const QUICK_PROMPTS = [
  'Shortlist top 3 backend candidates',
  'Schedule Aarav on Friday 11 AM IST',
  'Compare feedback for top candidates',
];

export function RecruiterAssistant({
  onShortlistTop,
  onScheduleApproved,
  onNotify,
}: RecruiterAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: 'Hi Naray! I can screen resumes, schedule Google Meet interviews and move candidates through your pipeline. What shall we do?',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const speechTranscriptRef = useRef<string>('');
  const recognitionRef = useRef<any>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const toggleRecording = async () => {
    if (recording && mediaRecorderRef.current) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      speechTranscriptRef.current = '';

      const SpeechRec =
        (window as unknown as Record<string, any>).SpeechRecognition ||
        (window as unknown as Record<string, any>).webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const recognition = new SpeechRec();
          recognition.continuous = true;
          recognition.interimResults = false;
          recognition.lang = 'en-US';
          recognition.onresult = (event: any) => {
            let transcript = '';
            for (let i = 0; i < event.results.length; i++) {
              transcript += event.results[i][0].transcript + ' ';
            }
            speechTranscriptRef.current = transcript.trim();
          };
          recognition.start();
          recognitionRef.current = recognition;
        } catch {
          recognitionRef.current = null;
        }
      }

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        onNotify('Transcribing audio…');
        try {
          const res = await apiClient.transcribeAudio(blob);
          const text = (res.text || speechTranscriptRef.current || '').trim();
          if (text) {
            setInput((prev) => (prev ? `${prev} ${text}` : text));
            onNotify('Voice transcribed ✓');
          } else {
            onNotify('No speech detected');
          }
        } catch {
          const fallback = speechTranscriptRef.current.trim();
          if (fallback) {
            setInput((prev) => (prev ? `${prev} ${fallback}` : fallback));
            onNotify('Voice transcribed ✓');
          } else {
            onNotify('Voice transcription failed');
          }
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setRecording(true);
      onNotify('Listening… click mic again to stop');
    } catch {
      onNotify('Microphone access denied or unavailable');
    }
  };

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || loading) return;
    if (!textOverride) setInput('');

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, sender: 'user', text: query };
    const thinkingId = `t-${Date.now()}`;
    const thinkingMsg: ChatMessage = {
      id: thinkingId,
      sender: 'ai',
      text: '🧠 Planning operation… → ⚙ Executing tools & agents…',
    };

    setMessages((prev) => [...prev, userMsg, thinkingMsg]);
    setLoading(true);

    try {
      let replyText: string | undefined;
      try {
        const streamRes = await apiClient.assistantChatStream(query, (statusMsg) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === thinkingId ? { ...m, text: statusMsg } : m))
          );
        });
        const r = streamRes?.result as Record<string, unknown> | string | undefined;
        if (typeof r === 'string') {
          replyText = r;
        } else if (r && typeof r === 'object') {
          replyText =
            (r.final_answer as string) ||
            (r.final_response as string) ||
            (r.response as string) ||
            (r.answer as string) ||
            (r.message as string) ||
            (r.reply as string) ||
            (r.output as string) ||
            (r.text as string) ||
            JSON.stringify(r, null, 2);
        }
      } catch {
        const res = await apiClient.assistantChat(query);
        const raw = res as Record<string, unknown>;
        const inner = (raw.result ?? raw) as Record<string, unknown> | string | undefined;
        if (typeof inner === 'string') {
          replyText = inner;
        } else if (inner && typeof inner === 'object') {
          replyText =
            (inner.final_answer as string) ||
            (inner.final_response as string) ||
            (inner.response as string) ||
            (inner.answer as string) ||
            (inner.message as string) ||
            (inner.reply as string) ||
            (inner.output as string) ||
            (inner.text as string) ||
            JSON.stringify(inner, null, 2);
        }
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === thinkingId
            ? { ...m, text: replyText || 'Operation completed.' }
            : m
        )
      );
    } catch (err) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === thinkingId
            ? {
                ...m,
                text: `Error: ${err instanceof Error ? err.message : 'Unable to reach AI Copilot backend.'}`,
              }
            : m
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = (msgId: string) => {
    setMessages((prev) => [
      ...prev.map((m) => (m.id === msgId ? { ...m, approvalCard: undefined } : m)),
      {
        id: `ok-${Date.now()}`,
        sender: 'ai',
        text: 'Approved ✓ Google Meet created and invite emailed.',
      },
    ]);
    onScheduleApproved?.();
    onNotify('Meet invite sent');
  };

  return (
    <div className="pg">
      <h1>AI Copilot</h1>
      <p className="mu">Plan, execute and approve hiring operations in plain language.</p>
      <div className="ch cd">
        <div className="ms" ref={listRef}>
          {messages.map((m) => (
            <React.Fragment key={m.id}>
              <div className={`m ${m.sender === 'ai' ? 'ai' : 'us'}`}>
                {m.sender === 'ai' && (
                  <span className="bot">
                    <Sparkles size={16} />
                  </span>
                )}
                <div className="bb">{m.text}</div>
              </div>
              {m.approvalCard && (
                <div className="ap">
                  <b>{m.approvalCard.title}</b>
                  <p className="mu" style={{ margin: '6px 0 12px' }}>
                    {m.approvalCard.description}
                  </p>
                  <button
                    type="button"
                    className="bt pr"
                    onClick={() => handleApprove(m.id)}
                  >
                    {m.approvalCard.actionLabel}
                  </button>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>

        <div className="qp">
          {QUICK_PROMPTS.map((q) => (
            <button key={q} type="button" className="chip" onClick={() => sendMessage(q)}>
              {q}
            </button>
          ))}
        </div>

        <div className="in">
          <input
            type="text"
            placeholder="Ask Hireloop AI anything…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          />
          <button
            type="button"
            className="ib"
            style={recording ? { borderColor: '#EF4444', color: '#EF4444' } : undefined}
            onClick={toggleRecording}
            aria-label={recording ? 'Stop recording' : 'Voice input'}
            title={recording ? 'Stop recording' : 'Voice input'}
          >
            {recording ? <MicOff size={18} /> : <Mic size={18} />}
          </button>
          <button type="button" className="bt pr" onClick={() => sendMessage()} disabled={loading}>
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
