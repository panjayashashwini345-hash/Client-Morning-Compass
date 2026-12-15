import { GatewayError, PaymentRequiredError, RateLimitError, streamResponse } from "@lovable.dev/ai-gateway";

/** An AI failure with a message that is safe to show on screen. */
export class AiUnavailableError extends Error {}

export interface JsonFormat {
  name: string;
  schema: Record<string, unknown>;
}

function safeMessage(error: GatewayError): string {
  if (error instanceof PaymentRequiredError) {
    return "AI credits have run out. Add credits to the workspace, then try again.";
  }
  if (error instanceof RateLimitError) {
    return "The AI is busy right now. Try again in a minute.";
  }
  return "The AI could not respond. Please try again.";
}

/** Runs one text generation to its end and returns the full text. An image, when given, is a data URL the model reads alongside the input. */
export async function generateText(options: {
  instructions: string;
  input: string;
  image?: string;
  json?: JsonFormat;
}): Promise<string> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: options.instructions,
      input:
        options.image === undefined
          ? options.input
          : [
              {
                role: "user",
                content: [
                  { type: "input_text", text: options.input },
                  { type: "input_image", image_url: options.image, detail: "high" },
                ],
              },
            ],
      ...(options.json
        ? {
            text: {
              format: {
                type: "json_schema" as const,
                name: options.json.name,
                schema: options.json.schema,
                strict: true,
              },
            },
          }
        : {}),
    });

    let text = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") {
        text += event.delta;
      } else if (event.type === "response.refusal.done") {
        throw new AiUnavailableError("The AI declined to answer this request.");
      }
    }
    return text.trim();
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("AI gateway error", JSON.stringify(error.toJSON()));
      throw new AiUnavailableError(safeMessage(error));
    }
    throw error;
  }
}
