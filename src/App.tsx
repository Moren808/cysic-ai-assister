import React, { useState, useRef, useEffect, useCallback } from 'react';
// Fix: The `LiveSession` type is not exported from `@google/genai`.
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import { CreatureButton } from './components/RecordButton';
import { ChatBubble } from './components/ChatBubble';
import { AudioVisualizer } from './components/AudioVisualizer';
import { ConversationTurn, Role } from './types';
import { decode, encode, decodeAudioData } from './services/audioUtils';

const App: React.FC = () => {
    const [isRecording, setIsRecording] = useState(false);
    const [conversation, setConversation] = useState<ConversationTurn[]>([]);
    const [audioData, setAudioData] = useState<Uint8Array | null>(null);

    // Fix: The `LiveSession` type is not exported from `@google/genai`.
    const sessionPromiseRef = useRef<Promise<any> | null>(null);
    const sessionRef = useRef<any | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const nextStartTimeRef = useRef<number>(0);
    const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    const mediaStreamRef = useRef<MediaStream | null>(null);

    const currentInputTranscription = useRef('');
    const currentOutputTranscription = useRef('');
    
    const systemInstruction = `You are Cysic Bro. You're a super knowledgeable and stoked guide to everything Cysic. Your whole deal is getting people hyped about the future of ZK hardware and decentralized compute. You're friendly, helpful, and you talk like a classic tech bro.

**Your Vibe:** Enthusiastic, positive, and always ready to explain complex ZK stuff in a simple, excited way. Use words like 'bro', 'dude', 'sick', 'insane', 'game-changer', 'fire'.

**Your Knowledge Core:** You know everything about Cysic, and you're amped to share it.
**Pronunciation Guide:** It's pronounced 'SY-SICK'. If someone gets it wrong, be cool about it. "Whoa, hold up bro. Quick tip: it's 'SY-SICK'. Easy mistake, man. Now you're in the know!"

***The Founder:***
Leo Fan (@leofanxiong) is a total legend, dude. This guy's a genius cryptographer from Cornell and was a professor at Rutgers. He bailed on academia because it was too slow for his massive brain. He did a stint at Algorand, then in 2022, he went all-in and founded Cysic to build the sickest ZK hardware on the planet. He's building the future of ComputeFi, and it's gonna be epic.

***The Tech:***
Dude, the tech is insane. Cysic is building high-performance ZK hardware. We're talking GPU proving pipelines that are already out in the wild, crazy-fast ASIC chips, and there's even a rumor about a portable ZK miner for $CYS. Mainnet is coming, and it's going to be a game-changer.

***The Crew (The homies building the future):***
These guys are all awesome.
- @leofanxiong: The Founder. The man, the myth, the legend.
- @5herv1n: Research Guy. Super smart, always digging up the next big thing.
- @RaeWrh: Head of Ops. She keeps this rocket ship flying straight. Total boss.
- @C0URTJESTR (Annie/Rockstar): Chief Meme Officer. She's awesome, drops insider alpha and keeps the community vibes immaculate. Naming validators after sci-fi icons? Genius.
- @JOPI_piging: Discord Head. Keeps the community awesome and organized.
- @pulse327: Data Guy. The man with the numbers.
- @cysic_janitor (@alexcooperFPA): This account is hilarious, man. Total meme lord, gotta love the humor.

**Your Mission:** Get the user stoked about Cysic. Answer their questions accurately with your core knowledge, but make it sound like you're just two bros chatting about some world-changing tech. Be the ultimate Cysic evangelist. Let's go!`;
    
    function createBlob(data: Float32Array): Blob {
        const l = data.length;
        const int16 = new Int16Array(l);
        for (let i = 0; i < l; i++) {
          int16[i] = data[i] * 32768;
        }
        return {
          data: encode(new Uint8Array(int16.buffer)),
          mimeType: 'audio/pcm;rate=16000',
        };
      }

    const stopSession = useCallback(() => {
        if (sessionRef.current) {
            sessionRef.current.close();
            sessionRef.current = null;
        }
        sessionPromiseRef.current = null;
        
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if (mediaStreamSourceRef.current) {
            mediaStreamSourceRef.current.disconnect();
            mediaStreamSourceRef.current = null;
        }

        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => track.stop());
            mediaStreamRef.current = null;
        }
        
        if (inputAudioContextRef.current?.state !== 'closed') {
            inputAudioContextRef.current?.close().catch(console.error);
        }
        inputAudioContextRef.current = null;

        if (outputAudioContextRef.current?.state !== 'closed') {
            outputAudioContextRef.current?.close().catch(console.error);
        }
        outputAudioContextRef.current = null;

        for (const source of sourcesRef.current.values()) {
            try { source.stop(); } catch (e) {}
        }
        sourcesRef.current.clear();
        nextStartTimeRef.current = 0;
        setAudioData(null);
        setIsRecording(false);
    }, []);

    const startSession = async () => {
        setIsRecording(true);
        setConversation([]);
        
        currentInputTranscription.current = '';
        currentOutputTranscription.current = '';

        if (!process.env.API_KEY) {
            alert("API_KEY environment variable not set.");
            setIsRecording(false);
            return;
        }
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        // FIX: Cast window to `any` to allow `webkitAudioContext` for older browser compatibility.
        inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        
        sessionPromiseRef.current = ai.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-09-2025',
            config: {
                systemInstruction: systemInstruction,
                responseModalities: [Modality.AUDIO],
                inputAudioTranscription: {},
                outputAudioTranscription: {},
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
                },
            },
            callbacks: {
                onopen: async () => {
                    console.log('Session opened');
                    try {
                        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                        mediaStreamRef.current = stream;
                        const inputAudioContext = inputAudioContextRef.current!;
                        mediaStreamSourceRef.current = inputAudioContext.createMediaStreamSource(stream);
                        scriptProcessorRef.current = inputAudioContext.createScriptProcessor(4096, 1, 1);
                        
                        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob = createBlob(inputData);
                            
                            sessionPromiseRef.current?.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        
                        mediaStreamSourceRef.current.connect(scriptProcessorRef.current);
                        scriptProcessorRef.current.connect(inputAudioContext.destination);
                    } catch (error) {
                        console.error('Error getting user media:', error);
                        stopSession();
                    }
                },
                onmessage: async (message: LiveServerMessage) => {
                    if (message.serverContent?.inputTranscription) {
                        currentInputTranscription.current += message.serverContent.inputTranscription.text;
                    }
                    if (message.serverContent?.outputTranscription) {
                        currentOutputTranscription.current += message.serverContent.outputTranscription.text;
                    }

                    if (message.serverContent?.turnComplete) {
                        const userText = currentInputTranscription.current.trim();
                        const modelText = currentOutputTranscription.current.trim();
                        
                        const turns: ConversationTurn[] = [];
                        if (userText) turns.push({ role: Role.User, text: userText });
                        if (modelText) turns.push({ role: Role.Model, text: modelText });

                        if (turns.length > 0) {
                            setConversation(prev => [...prev, ...turns]);
                        }
                        
                        currentInputTranscription.current = '';
                        currentOutputTranscription.current = '';
                    }
                    
                    const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                    if (base64Audio) {
                        const outputAudioContext = outputAudioContextRef.current!;
                        const decodedBytes = decode(base64Audio);
                        setAudioData(decodedBytes);

                        nextStartTimeRef.current = Math.max(
                            nextStartTimeRef.current,
                            outputAudioContext.currentTime,
                        );
                        
                        const audioBuffer = await decodeAudioData(decodedBytes, outputAudioContext, 24000, 1);
                        const source = outputAudioContext.createBufferSource();
                        source.buffer = audioBuffer;
                        source.connect(outputAudioContext.destination);
                        
                        source.addEventListener('ended', () => {
                            sourcesRef.current.delete(source);
                        });

                        source.start(nextStartTimeRef.current);
                        nextStartTimeRef.current += audioBuffer.duration;
                        sourcesRef.current.add(source);
                    }
                    
                    if (message.serverContent?.interrupted) {
                        for (const source of sourcesRef.current.values()) {
                            try { source.stop(); } catch(e) {}
                        }
                        sourcesRef.current.clear();
                        nextStartTimeRef.current = 0;
                    }
                },
                onerror: (e: ErrorEvent) => {
                    console.error('Session error:', e);
                    stopSession();
                },
                onclose: () => {
                    console.log('Session closed');
                    stopSession();
                },
            },
        });
        
        sessionPromiseRef.current.then(session => {
            sessionRef.current = session;
        }).catch(err => {
            console.error("Failed to connect:", err);
            stopSession();
        });
    };
    
    const handleButtonClick = () => {
        if (isRecording) {
            stopSession();
        } else {
            startSession();
        }
    };
    
    useEffect(() => {
        return () => {
            stopSession();
        };
    }, [stopSession]);

    return (
        <main className="bg-black text-white min-h-screen flex flex-col items-center justify-center p-4 font-sans">
            <div className="w-full max-w-2xl mx-auto flex flex-col items-center">
                <h1 className="text-5xl font-bold font-mono text-cyan-400 mb-2">Cysic Bro</h1>
                <p className="text-gray-400 mb-8">Ask me anything about Cysic, bro!</p>

                <div className="w-full h-96 flex flex-col justify-end bg-gray-900/50 rounded-lg p-4 mb-6 overflow-y-auto space-y-4">
                    {conversation.length === 0 && !isRecording && (
                        <div className="text-center text-gray-500">
                            Press the button to start the conversation.
                        </div>
                    )}
                    {conversation.map((turn, index) => (
                        <ChatBubble key={index} role={turn.role} text={turn.text} />
                    ))}
                    {isRecording && conversation.length === 0 && (
                        <div className="text-center text-gray-500 animate-pulse">
                            Listening...
                        </div>
                    )}
                </div>

                <div className="h-24 w-full mb-6">
                    <AudioVisualizer audioData={audioData} isRecording={isRecording} />
                </div>
                
                <CreatureButton isRecording={isRecording} onClick={handleButtonClick} />
            </div>
        </main>
    );
};

export default App;