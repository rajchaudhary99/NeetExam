import json
import time
import boto3
from fastapi import APIRouter, Depends, HTTPException
from openai import AsyncOpenAI
from app.auth import get_current_user
from app.config import (
    LLM_PROVIDER, OPENAI_API_KEY, OPENAI_MODEL, OLLAMA_URL, OLLAMA_MODEL,
    AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, BEDROCK_MODEL
)

router = APIRouter(prefix="/generate-questions", tags=["generate"])

SUBJECT_NAMES = {0: "Physics", 1: "Chemistry", 2: "Biology"}


def get_client():
    if LLM_PROVIDER == "ollama":
        import httpx
        return AsyncOpenAI(
            base_url=f"{OLLAMA_URL}/v1",
            api_key="ollama",
            http_client=httpx.AsyncClient(timeout=18000.0),  # 5 hours
        )
    return AsyncOpenAI(api_key=OPENAI_API_KEY)


def get_model():
    return OLLAMA_MODEL if LLM_PROVIDER == "ollama" else OPENAI_MODEL


def get_bedrock_client():
    return boto3.client(
        "bedrock-runtime",
        region_name=AWS_REGION,
        aws_access_key_id=AWS_ACCESS_KEY_ID,
        aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
    )


def call_bedrock(system: str, prompt: str) -> str:
    client = get_bedrock_client()
    body = json.dumps({
        "anthropic_version": "bedrock-2023-05-31",
        "max_tokens": 8192,
        "temperature": 0.1,
        "system": system,
        "messages": [{"role": "user", "content": prompt}],
    })
    response = client.invoke_model(modelId=BEDROCK_MODEL, body=body)
    result = json.loads(response["body"].read())
    return result["content"][0]["text"]


@router.post("")
async def generate_questions(req: dict, _: dict = Depends(get_current_user)):
    subject_name = SUBJECT_NAMES.get(req.get("subject", 2), "Biology")
    chapter = req.get("chapter") or None
    count = min(int(req.get("count", req.get("questionCount", 10))), 15 if LLM_PROVIDER == "ollama" else 40)
    difficulty = req.get("difficulty", "Mixed")
    test_type = req.get("test_type", "Custom")
    chapter_part = f"chapter: {chapter}" if chapter else "across various chapters of the full syllabus"

    difficulty_instruction = {
        "Easy":   "Focus on straightforward, direct questions testing basic definitions and simple concepts. Avoid complex calculations.",
        "Medium": "Use standard NEET exam difficulty. Mix conceptual and numerical questions as they appear in actual NEET papers.",
        "Hard":   "Use advanced, tricky questions with multi-step reasoning, complex numericals, and questions that test deep understanding. Include common misconceptions as wrong options.",
        "Mixed":  "Mix Easy (30%), Medium (50%), and Hard (20%) difficulty questions for a balanced practice session.",
    }.get(difficulty, "Use standard NEET exam difficulty.")

    type_instruction = {
        "WeakTopic":          f"Focus exclusively on the most commonly misunderstood and error-prone concepts in {chapter_part}. Target conceptual gaps.",
        "FullSyllabus":       f"Cover all major chapters of {subject_name} NEET syllabus proportionally.",
        "SubjectWise":        f"Cover all chapters of {subject_name} with balanced topic distribution.",
        "AiatsPrep":          f"Simulate AIATS-style questions for {subject_name} {chapter_part}. Include assertion-reason and multi-concept questions.",
        "ChapterWise":        f"Focus entirely on {chapter_part} with comprehensive coverage of all sub-topics.",
    }.get(test_type, "")

    mcq_count = max(1, round(count * 0.25))  # ~25% MCQ
    scq_count = count - mcq_count

    prompt = (
        f"Generate exactly {count} NEET-level questions for "
        f"{subject_name} {chapter_part}. "
        f"Difficulty: {difficulty}. {difficulty_instruction} "
        f"{type_instruction}\n\n"
        f"IMPORTANT: Generate exactly {scq_count} SCQ (single correct) and {mcq_count} MCQ (multiple correct) questions. "
        "For MCQ questions, 2 or more options must be correct.\n\n"
        "For EACH question you MUST follow this exact process:\n"
        "1. Write the question and 4 options.\n"
        "2. SOLVE IT COMPLETELY: show every calculation step.\n"
        "3. Your calculated answer determines correctOption — find which option index (0,1,2,3) matches your answer.\n"
        "4. Set correctOption = that index. Do NOT set correctOption to a different index.\n"
        "5. Write explanation starting with the full solution, ending with: 'Therefore, the correct answer is option [A/B/C/D]: [value].' where the letter matches correctOption.\n"
        "6. VERIFY: re-read your explanation's final answer — does it match correctOption? If not, fix correctOption.\n\n"
        "FORBIDDEN: Never say 'correct answer is option B' if correctOption is 0 (A). The letter in the explanation MUST match correctOption index (0=A,1=B,2=C,3=D).\n\n"
        "Return ONLY a valid JSON array. Each object: "
        "text (string), options (array of exactly 4 strings), "
        "correctOption (integer 0-3), correctOptions (array of integers), "
        "questionType (\"SCQ\" or \"MCQ\"), explanation (string), chapter (string). "
        "No markdown, no extra text, just the JSON array."
    )

    system = (
        "You are an expert NEET exam teacher and question setter with deep knowledge of Physics, Chemistry, and Biology. "
        "You always respond with valid JSON arrays only, no markdown or extra text. "
        "CRITICAL RULE 1: For every question, solve it yourself first using correct formulas, then set correctOption and correctOptions to match your solution. "
        "CRITICAL RULE 2: The explanation MUST state the same answer as correctOption. Never say 'the correct answer is X' in the explanation if X does not match correctOption. "
        "CRITICAL RULE 3: For numerical questions, show the full calculation in the explanation and confirm the final answer matches correctOption. "
        "CRITICAL RULE 4: For MCQ questions, correctOptions must contain ALL correct option indices. "
        "Write explanations like a teacher explaining to a student — clear, detailed, covering the concept deeply, "
        "mentioning why wrong options are wrong, and including memory tips where helpful. "
        "The explanation must be at least 4 sentences long. Never write a one-line explanation. "
        "Before finalizing each question, verify: does the explanation's conclusion match correctOption? If not, fix it."
    )

    print(f"[LLM] provider={LLM_PROVIDER} model={OLLAMA_MODEL if LLM_PROVIDER == 'ollama' else BEDROCK_MODEL} count={count} chapters={len(chapter.split(',')) if chapter else 0}")
    t0 = time.time()
    try:
        if LLM_PROVIDER == "bedrock":
            raw = call_bedrock(system, prompt)
        else:
            client = get_client()
            response = await client.chat.completions.create(
                model=get_model(),
                temperature=0.1,
                messages=[
                    {"role": "system", "content": system},
                    {"role": "user", "content": prompt},
                ],
            )
            raw = response.choices[0].message.content.strip()
    except Exception as e:
        print(f"[LLM] ERROR after {time.time()-t0:.1f}s — {type(e).__name__}: {e}")
        raise HTTPException(status_code=500, detail=f"LLM call failed: {str(e)}")
    print(f"[LLM] done in {time.time()-t0:.1f}s — raw_len={len(raw)}")


    if "```" in raw:
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    raw = raw.strip()

    start = raw.find("[")
    end = raw.rfind("]") + 1
    if start == -1 or end == 0:
        raise HTTPException(status_code=500, detail=f"AI returned invalid JSON: {raw[:200]}")
    raw = raw[start:end]

    try:
        data = json.loads(raw)
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"JSON parse error: {str(e)} | raw: {raw[:200]}")

    OPTION_LABELS = ['A', 'B', 'C', 'D']

    def validate_and_fix(item: dict) -> dict:
        import re
        options = item["options"][:4]
        correct_idx = int(item["correctOption"])
        explanation = item.get("explanation", "")

        # Strategy 1: find '= X' in explanation where X matches a different option
        for i, opt in enumerate(options):
            if i == correct_idx:
                continue
            opt_stripped = opt.strip()
            if not opt_stripped:
                continue
            escaped = re.escape(opt_stripped)
            if re.search(rf'=\s*{escaped}', explanation):
                # Check current correctOption value is NOT also a result in explanation
                cur_val = options[correct_idx].strip()
                if not re.search(rf'=\s*{re.escape(cur_val)}', explanation):
                    print(f"[VALIDATE] Fix correctOption {correct_idx}->{i} (explanation result={opt_stripped})")
                    correct_idx = i
                    item["correctOption"] = i
                    item["correctOptions"] = [i]
                    break

        # Strategy 2: extract numeric result from explanation and match to nearest option
        if correct_idx == int(item.get("_original_correct", correct_idx)):
            # Try to find the last numeric result in explanation e.g. "= 0.125"
            nums = re.findall(r'=\s*([0-9]+\.?[0-9]*)', explanation)
            if nums:
                calc_result = float(nums[-1])
                # Find which option is numerically closest to calc_result
                best_i, best_diff = correct_idx, float('inf')
                for i, opt in enumerate(options):
                    try:
                        opt_num = float(re.search(r'[0-9]+\.?[0-9]*', opt).group())
                        diff = abs(opt_num - calc_result)
                        if diff < best_diff:
                            best_diff, best_i = diff, i
                    except Exception:
                        continue
                if best_i != correct_idx and best_diff < 0.01:
                    print(f"[VALIDATE] Numeric fix correctOption {correct_idx}->{best_i} (calc={calc_result})")
                    correct_idx = best_i
                    item["correctOption"] = best_i
                    item["correctOptions"] = [best_i]

        # Rewrite the trailing answer statement to match correctOption
        correct_label = OPTION_LABELS[correct_idx]
        correct_value = options[correct_idx] if correct_idx < len(options) else ""
        explanation = re.sub(r'\.?\s*The correct answer is option [A-D][^.]*\.?\s*$', '', explanation).rstrip()
        explanation += f" The correct answer is option {correct_label}: {correct_value}."
        item["explanation"] = explanation
        return item

    return {
        "questions": [
            {
                "text": item["text"],
                "options": item["options"][:4],
                "correctOption": int(validate_and_fix(item)["correctOption"]),
                "correctOptions": [int(x) for x in item.get("correctOptions", [item["correctOption"]])],
                "questionType": "MCQ" if len(item.get("correctOptions", [])) > 1 else "SCQ",
                "explanation": item.get("explanation", ""),
                "chapter": item.get("chapter", chapter or subject_name),
            }
            for item in data
        ]
    }
