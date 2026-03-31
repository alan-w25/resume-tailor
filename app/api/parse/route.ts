import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { PARSE_PROMPT } from '@/lib/prompts';
import { ParsedResume } from '@/lib/types';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const { resumeText } = await request.json();

    if (!resumeText || typeof resumeText !== 'string' || resumeText.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Resume text is required and must be non-empty' },
        { status: 400 }
      );
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json(
        { success: false, error: 'API key not configured' },
        { status: 500 }
      );
    }

    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 4096,
      system: PARSE_PROMPT,
      messages: [
        {
          role: 'user',
          content: resumeText,
        },
      ],
    });

    let responseText =
      response.content[0].type === 'text' ? response.content[0].text : '';

    // Remove markdown code blocks if present
    if (responseText.startsWith('```')) {
      const match = responseText.match(/```(?:json)?\n?([\s\S]*?)\n?```/);
      if (match) {
        responseText = match[1];
      }
    }

    let parsedData: ParsedResume;
    try {
      parsedData = JSON.parse(responseText);
    } catch (error) {
      console.error('JSON parse error:', error);
      console.error('Response text:', responseText.substring(0, 500));
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to parse resume as JSON. The model may have returned invalid JSON.'
        },
        { status: 500 }
      );
    }

    // Basic validation of parsed data structure
    if (!parsedData.name || !parsedData.contact || !parsedData.experiences) {
      return NextResponse.json(
        { success: false, error: 'Invalid resume data structure' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, data: parsedData },
      { status: 200 }
    );
  } catch (error) {
    console.error('Parse error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: `Failed to parse resume: ${errorMessage}` },
      { status: 500 }
    );
  }
}
