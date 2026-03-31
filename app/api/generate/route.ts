import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { GENERATE_PROMPT } from '@/lib/prompts';
import { LATEX_TEMPLATE } from '@/lib/template';
import { ParsedResume } from '@/lib/types';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const { parsedResume, jobDescription } = await request.json();

    if (!parsedResume || typeof parsedResume !== 'object') {
      return NextResponse.json(
        { success: false, error: 'Valid parsed resume object is required' },
        { status: 400 }
      );
    }

    if (!jobDescription || typeof jobDescription !== 'string' || jobDescription.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Job description is required and must be non-empty' },
        { status: 400 }
      );
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json(
        { success: false, error: 'API key not configured' },
        { status: 500 }
      );
    }

    const systemPrompt = `${GENERATE_PROMPT}

Here is the LaTeX template to use:
${LATEX_TEMPLATE}`;

    const userMessage = `PARSED RESUME DATA:
${JSON.stringify(parsedResume, null, 2)}

JOB DESCRIPTION:
${jobDescription}

Generate a tailored LaTeX resume that emphasizes relevant experiences and skills for this role. Output only the complete LaTeX document, ready to compile.`;

    const response = await client.messages.create({
      model: 'claude-sonnet-4-5-20241022',
      max_tokens: 8192,
      temperature: 0.3,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: userMessage,
        },
      ],
    });

    const latexCode =
      response.content[0].type === 'text' ? response.content[0].text : '';

    // Validate LaTeX structure
    if (!latexCode.includes('\\begin{document}') || !latexCode.includes('\\end{document}')) {
      return NextResponse.json(
        { success: false, error: 'Generated LaTeX missing document structure' },
        { status: 500 }
      );
    }

    // Remove markdown code blocks if present
    let cleanedLatex = latexCode;
    if (latexCode.startsWith('```')) {
      const match = latexCode.match(/```(?:latex)?\n([\s\S]*)\n```/);
      if (match) {
        cleanedLatex = match[1];
      }
    }

    return NextResponse.json(
      { success: true, latex: cleanedLatex },
      { status: 200 }
    );
  } catch (error) {
    console.error('Generate error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: `Failed to generate resume: ${errorMessage}` },
      { status: 500 }
    );
  }
}
