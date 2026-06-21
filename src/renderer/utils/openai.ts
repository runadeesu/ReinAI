import OpenAI from 'openai';

let client: OpenAI | null = null;

export function initOpenAI(apiKey: string) {
  client = new OpenAI({
    apiKey,
    dangerouslyAllowBrowser: true,
  });
  return client;
}

export function getOpenAIClient() {
  return client;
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
  model: string = 'gpt-4o'
) {
  if (!client) throw new Error('OpenAI not initialized');

  const allMessages = [
    { role: 'system' as const, content: SYSTEM_PROMPT },
    ...messages,
  ];

  try {
    const stream = await client.chat.completions.create({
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

export async function executeCodexStyle(
  instruction: string,
  context: string,
  callbacks: StreamCallbacks,
  model: string = 'gpt-4o'
) {
  if (!client) throw new Error('OpenAI not initialized');

  const messages = [
    {
      role: 'system' as const,
      content: `${SYSTEM_PROMPT}\n\nYou are now in PC operation mode. The user wants you to help execute tasks on their computer. Provide shell commands, scripts, and file operations. Always explain what each command does before suggesting it. Wrap commands in \`\`\`bash blocks.`,
    },
    {
      role: 'user' as const,
      content: `Context:\n${context}\n\nInstruction: ${instruction}`,
    },
  ];

  try {
    const stream = await client.chat.completions.create({
      model,
      messages,
      stream: true,
      temperature: 0.2,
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
