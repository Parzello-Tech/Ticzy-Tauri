import type { CategoryKey } from "@/data/ticzy-data"

export const CLASSIFIER_API_BASE_URL =
  "https://itsprzvl-modelbertticzy.hf.space"

export interface ClassifyAlternative {
  category: CategoryKey
  confidence: number
}

export interface ClassifyResponse {
  status: string
  description: string
  category: CategoryKey
  confidence: number
  confidence_level: string
  needs_review: boolean
  alternatives?: ClassifyAlternative[]
}

/**
 * Classifies a transaction description into a Ticzy category using the
 * ModelBERTTiczy Hugging Face Space REST API.
 */
export async function classifyTransactionDescription(
  description: string,
  signal?: AbortSignal
): Promise<ClassifyResponse | null> {
  const trimmed = description.trim()
  if (trimmed.length < 3) return null

  try {
    const res = await fetch(`${CLASSIFIER_API_BASE_URL}/api/classify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ description: trimmed }),
      signal,
    })

    if (!res.ok) return null
    const data = (await res.json()) as ClassifyResponse
    if (data?.status !== "success" || !data.category) return null
    return data
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return null
    }
    return null
  }
}
