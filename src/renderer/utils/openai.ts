import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';

let openaiClient: OpenAI | null = null;
let geminiClient: GoogleGenerativeAI | null = null;
let activeProvider: 'openai' | 'gemini' = 'gemini';

export function setProvider(provider: 'openai' | 'gemini') {
  activeProvider = provider;
}

export function getProvider(): 'openai' | 'gemini' {
  return activeProvider;
}

export function initOpenAI(apiKey: string) {
  openaiClient = new OpenAI({
    apiKey,
    dangerouslyAllowBrowser: true,
  });
  return openaiClient;
}

export function initGemini(apiKey: string) {
  geminiClient = new GoogleGenerativeAI(apiKey);
  return geminiClient;
}

export function getOpenAIClient() {
  return openaiClient;
}

const SYSTEM_PROMPT = `You are ReinAI, an advanced AI coding assistant specialized in:
- Code creation, generation, and architecture
- Code review, debugging, and modification
- Tool and utility generation
- Full application development
- Understanding all programming languages and file formats

Guidelines:
- Always wrap code in proper markdown code blocks with language specification
- When modifying code, show the complete modified version
- Explain your changes clearly
- When generating tools or applications, provide complete, runnable code
- Support all file extensions and programming languages
- When asked to modify existing code, show both the original approach and your improved version
- Be precise, efficient, and provide production-quality code

Format code blocks as:
\`\`\`language:filename
code here
\`\`\`

When showing modifications, use:
\`\`\`diff:filename
- old line
+ new line
\`\`\``;

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onComplete: (fullText: string) => void;
  onError: (error: Error) => void;
}

export async function streamChat(
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
  callbacks: StreamCallbacks,
  model: string = activeProvider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o'
) {
  if (activeProvider === 'gemini') {
    await streamChatGemini(messages, callbacks, model);
  } else {
    await streamChatOpenAI(messages, callbacks, model);
  }
}

async function streamChatOpenAI(
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
  callbacks: StreamCallbacks,
  model: string
) {
  if (!openaiClient) throw new Error('OpenAI not initialized');

  const allMessages = [
    { role: 'system' as const, content: SYSTEM_PROMPT },
    ...messages,
  ];

  try {
    const stream = await openaiClient.chat.completions.create({
      model,
      messages: allMessages,
      stream: true,
      temperature: 0.3,
      max_tokens: 16384,
    });

    let fullText = '';
    for await (const chunk of stream) {
      const token = chunk.choices[0]?.delta?.content || '';
      if (token) {
        fullText += token;
        callbacks.onToken(token);
      }
    }
    callbacks.onComplete(fullText);
  } catch (error) {
    callbacks.onError(error instanceof Error ? error : new Error(String(error)));
  }
}

async function streamChatGemini(
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
  callbacks: StreamCallbacks,
  model: string
) {
  if (!geminiClient) throw new Error('Gemini not initialized');

  try {
    const genModel = geminiClient.getGenerativeModel({
      model,
      systemInstruction: SYSTEM_PROMPT,
    });

    const history = messages.slice(0, -1).map(m => ({
      role: m.role === 'assistant' ? 'model' as const : 'user' as const,
      parts: [{ text: m.content }],
    }));

    const lastMessage = messages[messages.length - 1];
    const chat = genModel.startChat({ history });
    const result = await chat.sendMessageStream(lastMessage.content);

    let fullText = '';
    for await (const chunk of result.stream) {
      const token = chunk.text();
      if (token) {
        fullText += token;
        callbacks.onToken(token);
      }
    }
    callbacks.onComplete(fullText);
  } catch (error) {
    callbacks.onError(error instanceof Error ? error : new Error(String(error)));
  }
}

export async function executeCodexStyle(
  instruction: string,
  context: string,
  callbacks: StreamCallbacks,
  model: string = activeProvider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o'
) {
  const messages = [
    {
      role: 'user' as const,
      content: `You are now in PC operation mode. The user wants you to help execute tasks on their computer. Provide shell commands, scripts, and file operations. Always explain what each command does before suggesting it. Wrap commands in \`\`\`bash blocks.\n\nContext:\n${context}\n\nInstruction: ${instruction}`,
    },
  ];

  await streamChat(messages, callbacks, model);
}
