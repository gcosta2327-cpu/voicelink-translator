import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';

// Manual base64 encode/decode functions
function encode(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

export function decode(base64: string): Uint8Array {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}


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

let sessionPromise: Promise<any> | null = null;
let mediaStream: MediaStream | null = null;
let inputAudioContext: AudioContext | null = null;
let outputAudioContext: AudioContext | null = null;
let scriptProcessor: ScriptProcessorNode | null = null;
let mediaStreamSource: MediaStreamAudioSourceNode | null = null;
let outputNode: GainNode | null = null;
let sources = new Set<AudioBufferSourceNode>();
let nextStartTime = 0;
let currentInputTranscription = '';
let currentOutputTranscription = '';

// For audio visualizer
let analyserNode: AnalyserNode | null = null;
let audioDataArray: Uint8Array | null = null;
let audioLevelInterval: number | null = null;


export interface SessionConfig {
    sourceLangName: string;
    targetLangName: string;
    onInputTranscriptionUpdate: (text: string) => void;
    onOutputTranscriptionUpdate: (text: string) => void;
    onAudioLevel: (level: number) => void;
    onTurnComplete: (input: string, output: string) => void;
    onError: (error: string) => void;
    onClose: () => void;
}

export const geminiService = {
    startSession: async (config: SessionConfig) => {
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            
            if (sessionPromise) {
                await geminiService.stopSession();
            }

            mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });

            inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            outputNode = outputAudioContext.createGain();
            outputNode.connect(outputAudioContext.destination);

            sources = new Set<AudioBufferSourceNode>();
            nextStartTime = 0;
            currentInputTranscription = '';
            currentOutputTranscription = '';

            // Setup for audio visualizer
            analyserNode = inputAudioContext.createAnalyser();
            analyserNode.fftSize = 256;
            const bufferLength = analyserNode.frequencyBinCount;
            audioDataArray = new Uint8Array(bufferLength);
            
            const systemInstruction = `You are an expert, real-time translator. The user will speak in ${config.sourceLangName}. Your task is to listen to the user and provide a direct, immediate translation in ${config.targetLangName}. Do not add any extra commentary, greetings, or explanations. Only output the translated speech.`;
            
            sessionPromise = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        mediaStreamSource = inputAudioContext!.createMediaStreamSource(mediaStream!);
                        scriptProcessor = inputAudioContext!.createScriptProcessor(4096, 1, 1);
                        
                        scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob = createBlob(inputData);
                            sessionPromise?.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        
                        mediaStreamSource.connect(analyserNode);
                        analyserNode.connect(scriptProcessor);
                        scriptProcessor.connect(inputAudioContext!.destination);

                        audioLevelInterval = window.setInterval(() => {
                          if (analyserNode && audioDataArray) {
                            analyserNode.getByteTimeDomainData(audioDataArray);
                            let sum = 0;
                            for (let i = 0; i < audioDataArray.length; i++) {
                                const normalizedSample = (audioDataArray[i] / 128.0) - 1;
                                sum += normalizedSample * normalizedSample;
                            }
                            const rms = Math.sqrt(sum / audioDataArray.length);
                            config.onAudioLevel(rms * 150); // Scale for better visualization
                          }
                        }, 100);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        if (message.serverContent?.inputTranscription) {
                            currentInputTranscription += message.serverContent.inputTranscription.text;
                            config.onInputTranscriptionUpdate(currentInputTranscription);
                        }
                        if (message.serverContent?.outputTranscription) {
                            currentOutputTranscription += message.serverContent.outputTranscription.text;
                            config.onOutputTranscriptionUpdate(currentOutputTranscription);
                        }
                        if (message.serverContent?.turnComplete) {
                            config.onTurnComplete(currentInputTranscription, currentOutputTranscription);
                            currentInputTranscription = '';
                            currentOutputTranscription = '';
                        }
                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (base64Audio) {
                            const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContext!, 24000, 1);
                            nextStartTime = Math.max(nextStartTime, outputAudioContext!.currentTime);
                            const source = outputAudioContext!.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputNode!);
                            source.addEventListener('ended', () => sources.delete(source));
                            source.start(nextStartTime);
                            nextStartTime += audioBuffer.duration;
                            sources.add(source);
                        }
                         if (message.serverContent?.interrupted) {
                            for (const source of sources.values()) {
                                source.stop();
                                sources.delete(source);
                            }
                            nextStartTime = 0;
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Gemini session error:', e);
                        config.onError('An error occurred with the translation service.');
                        geminiService.stopSession();
                    },
                    onclose: (e: CloseEvent) => {
                        config.onClose();
                        geminiService.stopSession();
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                    systemInstruction,
                },
            });

            await sessionPromise;

        } catch (error) {
            console.error('Failed to start session:', error);
            config.onError('Could not access microphone or start translation service.');
        }
    },
    stopSession: async () => {
        if (audioLevelInterval) {
            clearInterval(audioLevelInterval);
            audioLevelInterval = null;
        }
        if (scriptProcessor) {
            scriptProcessor.disconnect();
            scriptProcessor = null;
        }
        if (analyserNode) {
            analyserNode.disconnect();
            analyserNode = null;
        }
        if (mediaStreamSource) {
            mediaStreamSource.disconnect();
            mediaStreamSource = null;
        }
        if (mediaStream) {
            mediaStream.getTracks().forEach(track => track.stop());
            mediaStream = null;
        }
        if (inputAudioContext && inputAudioContext.state !== 'closed') {
            await inputAudioContext.close();
            inputAudioContext = null;
        }
        if (outputAudioContext && outputAudioContext.state !== 'closed') {
            await outputAudioContext.close();
            outputAudioContext = null;
        }

        if(sessionPromise) {
            const session = await sessionPromise;
            session.close();
            sessionPromise = null;
        }
    },
    translateText: async (text: string, sourceLangName: string, targetLangName: string): Promise<string> => {
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: `Translate the following text from ${sourceLangName} to ${targetLangName}: "${text}"`,
                config: {
                    systemInstruction: 'You are a direct translator. Only provide the translation for the given text, without any extra commentary, greetings, or explanations.'
                }
            });
            return response.text;
        } catch (error) {
            console.error("Text translation failed:", error);
            throw new Error("Failed to translate the text.");
        }
    },
};
