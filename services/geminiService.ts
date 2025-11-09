
import { GoogleGenAI, LiveServerMessage, Modality, Blob, FunctionDeclaration, Type } from '@google/genai';

// Manual base64 encode/decode functions as required by Gemini docs
function encode(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function decode(base64: string): Uint8Array {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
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

const setDetectedLanguageFunctionDeclaration: FunctionDeclaration = {
    name: 'setDetectedLanguage',
    description: 'Sets the detected source language of the user.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            languageName: {
                type: Type.STRING,
                description: 'The name of the detected language (e.g., "French").',
            },
            languageCode: {
                type: Type.STRING,
                description: 'The BCP-47 code for the detected language (e.g., "fr-FR").',
            },
        },
        required: ['languageName', 'languageCode'],
    },
};


// Fix: The LiveSession type is not exported from the @google/genai library. Using 'any' to avoid a compile-time error while maintaining functionality.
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
let detectedSourceLangName: string | null = null;
let detectedSourceLangCode: string | null = null;

export interface SessionConfig {
    sourceLangName: string;
    targetLangName: string;
    onInputTranscriptionUpdate: (text: string) => void;
    onOutputTranscriptionUpdate: (text: string) => void;
    onLanguageDetect: (langName: string, langCode: string) => void;
    onTurnComplete: (input: string, output: string, detectedLangCode?: string, detectedLangName?: string) => void;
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
            detectedSourceLangCode = null;
            detectedSourceLangName = null;

            let systemInstruction: string;
            let tools: any[] | undefined = undefined;

            if (config.sourceLangName === 'Auto-detect') {
                systemInstruction = `You are an expert, real-time translator. First, detect the language the user is speaking. As soon as you detect it, call the 'setDetectedLanguage' function with the name and BCP-47 code of the detected language. After that, provide a direct, immediate translation of what they say into ${config.targetLangName}. Do not add any extra commentary, greetings, or explanations. Only output the translated speech.`;
                tools = [{ functionDeclarations: [setDetectedLanguageFunctionDeclaration] }];
            } else {
                systemInstruction = `You are an expert, real-time translator. The user will speak in ${config.sourceLangName}. Your task is to listen to the user and provide a direct, immediate translation in ${config.targetLangName}. Do not add any extra commentary, greetings, or explanations. Only output the translated speech.`;
            }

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
                        
                        mediaStreamSource.connect(scriptProcessor);
                        scriptProcessor.connect(inputAudioContext!.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        if (message.toolCall) {
                            for (const fc of message.toolCall.functionCalls) {
                                if (fc.name === 'setDetectedLanguage') {
                                    detectedSourceLangName = fc.args.languageName;
                                    detectedSourceLangCode = fc.args.languageCode;
                                    config.onLanguageDetect(detectedSourceLangName, detectedSourceLangCode);
                                    sessionPromise?.then((session) => {
                                        session.sendToolResponse({
                                            functionResponses: { id : fc.id, name: fc.name, response: { result: "ok" } }
                                        });
                                    });
                                }
                            }
                        }
                        if (message.serverContent?.inputTranscription) {
                            currentInputTranscription += message.serverContent.inputTranscription.text;
                            config.onInputTranscriptionUpdate(currentInputTranscription);
                        }
                        if (message.serverContent?.outputTranscription) {
                            currentOutputTranscription += message.serverContent.outputTranscription.text;
                            config.onOutputTranscriptionUpdate(currentOutputTranscription);
                        }
                        if (message.serverContent?.turnComplete) {
                            config.onTurnComplete(currentInputTranscription, currentOutputTranscription, detectedSourceLangCode ?? undefined, detectedSourceLangName ?? undefined);
                            currentInputTranscription = '';
                            currentOutputTranscription = '';
                            detectedSourceLangCode = null;
                            detectedSourceLangName = null;
                        }
                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (base64Audio) {
                            nextStartTime = Math.max(nextStartTime, outputAudioContext!.currentTime);
                            const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContext!, 24000, 1);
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
                    tools,
                },
            });

            await sessionPromise;

        } catch (error) {
            console.error('Failed to start session:', error);
            config.onError('Could not access microphone or start translation service.');
        }
    },
    stopSession: async () => {
        if (scriptProcessor) {
            scriptProcessor.disconnect();
            scriptProcessor = null;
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
    translateText: async (text: string, sourceLangName: string, targetLangName: string): Promise<{ translation: string, detectedLanguageName: string | null, detectedLanguageCode: string | null }> => {
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

            if (sourceLangName === 'Auto-detect') {
                const response = await ai.models.generateContent({
                    model: 'gemini-2.5-flash',
                    contents: `Detect the language of the following text and translate it to ${targetLangName}. Text: "${text}"`,
                    config: {
                        responseMimeType: "application/json",
                        responseSchema: {
                            type: Type.OBJECT,
                            properties: {
                                detectedLanguageName: { type: Type.STRING, description: 'The name of the detected language (e.g., "French").' },
                                detectedLanguageCode: { type: Type.STRING, description: 'The BCP-47 code for the detected language (e.g., "fr-FR").' },
                                translation: { type: Type.STRING, description: 'The translated text.' }
                            },
                            required: ['detectedLanguageName', 'detectedLanguageCode', 'translation']
                        },
                        systemInstruction: 'You are a language detector and translator. Respond with a JSON object containing the detected language name, its BCP-47 code, and the translation.'
                    }
                });
                // Fix: Cast the parsed JSON to a specific type to avoid 'unknown' type errors.
                const result = JSON.parse(response.text) as { translation: string; detectedLanguageName: string; detectedLanguageCode: string; };
                return {
                    translation: result.translation,
                    detectedLanguageName: result.detectedLanguageName,
                    detectedLanguageCode: result.detectedLanguageCode
                };
            } else {
                 const response = await ai.models.generateContent({
                    model: 'gemini-2.5-flash',
                    contents: `Translate the following text from ${sourceLangName} to ${targetLangName}: "${text}"`,
                    config: {
                        systemInstruction: 'You are a direct translator. Only provide the translation for the given text, without any extra commentary, greetings, or explanations.'
                    }
                });
                return { translation: response.text, detectedLanguageName: null, detectedLanguageCode: null };
            }
        } catch (error) {
            console.error("Text translation failed:", error);
            throw new Error("Failed to translate the text.");
        }
    }
};
