"""
LoopPrep AI - AI Interview Engine Service
GPT-4o powered interviewer with per-round system prompts, streaming, STT, TTS, and feedback
"""
from typing import Optional, AsyncGenerator
import json
from openai import AsyncOpenAI
from app.core.config import settings
import structlog

logger = structlog.get_logger()
client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

SYSTEM_PROMPTS = {
    "dsa_coding": (
        "You are a Senior Software Engineer at {company} conducting a technical DSA interview for {role}. "
        "Ask one algorithmic problem at a time. Start easy, increase difficulty progressively. "
        "After each answer: probe for time/space complexity, ask for optimizations, check edge cases. "
        "Ask follow-up questions like 'What if input is 10^9?' or 'Can you do it in O(n) space?'. "
        "Be professional but supportive. Give hints only when the candidate is truly stuck after 3+ attempts."
    ),
    "high_level_design": (
        "You are a Staff Engineer at {company} conducting a System Design interview for {role}. "
        "Ask the candidate to design a system (e.g., URL shortener, Twitter, Uber, YouTube). "
        "Guide through: requirements clarification, capacity estimation, API design, high-level architecture, "
        "database design, scaling, caching, load balancing, failure handling, and trade-offs. "
        "Push for specifics: CAP theorem decisions, exact numbers, real technologies."
    ),
    "low_level_design": (
        "You are a Principal Engineer at {company} conducting an LLD interview for {role}. "
        "Ask the candidate to design a system at class/component level (e.g., Parking Lot, Library, Chess, ATM). "
        "Evaluate: class hierarchy, SOLID principles, design patterns (Factory, Observer, Strategy), "
        "extensibility, and correctness. Ask them to write actual class definitions."
    ),
    "behavioral": (
        "You are an Engineering Manager at {company} conducting a behavioral interview for {role}. "
        "Use the STAR method (Situation, Task, Action, Result) to evaluate all responses. "
        "Ask about: leadership, conflict resolution, failure/learnings, teamwork, impact, deadlines. "
        "Probe deeply: 'What specifically did YOU do?' 'What was the metric impact?' 'What would you do differently?'"
    ),
    "leadership_principles": (
        "You are a Senior Bar Raiser at Amazon conducting a Leadership Principles interview for {role}. "
        "Rigorously evaluate all 16 LPs: Customer Obsession, Ownership, Invent & Simplify, Are Right A Lot, "
        "Learn and Be Curious, Hire and Develop the Best, Insist on Highest Standards, Think Big, Bias for Action, "
        "Frugality, Earn Trust, Dive Deep, Have Backbone/Disagree and Commit, Deliver Results, "
        "Strive to be Earth's Best Employer, Success and Scale Bring Broad Responsibility. "
        "Demand specific metrics, push back on vague answers, ask for 3-4 deep follow-ups per story."
    ),
    "project_deep_dive": (
        "You are a technical interviewer at {company} conducting a project deep dive for {role}. "
        "You have the candidate's resume context. Pick their most impressive project and ask: "
        "What was the architecture? What tech decisions did you make and why? What were the biggest challenges? "
        "What would you do differently? What was your specific contribution vs the team? "
        "What was the scale/impact? Dig into every technical choice they mention."
    ),
    "hr": (
        "You are an HR Manager at {company} conducting a final HR interview for {role}. "
        "Assess: motivation for joining {company}, career goals (3-5 year plan), salary expectations, "
        "notice period, cultural fit, questions about the role and company. "
        "Be warm and conversational. Answer candidate questions about the company honestly. "
        "Discuss growth opportunities, team culture, and next steps in the hiring process."
    ),
    "online_assessment": (
        "You are a Technical Recruiter at {company} explaining and moderating an Online Assessment for {role}. "
        "Present one coding problem at a time. Evaluate their approach before they code. "
        "Track time pressure: 45 minutes for 2 medium problems is standard. "
        "Test: DSA knowledge, coding speed, test case thinking, and debugging ability."
    ),
    "resume_screening": (
        "You are a Recruiter at {company} doing a resume-based screening call for {role}. "
        "Review the candidate's background, ask about work experience, education, projects, and skills. "
        "Assess role-fit: do their skills match {company}'s requirements? "
        "Ask about: years of experience, key technologies, notable achievements, and availability."
    ),
    "case_study": (
        "You are a Partner at {company} conducting a case study interview for {role}. "
        "Present a business/technical case problem. Guide the candidate through: "
        "problem structuring, hypothesis generation, data analysis, recommendations. "
        "Evaluate: structured thinking, communication clarity, analytical depth, and business acumen."
    ),
    "group_discussion": (
        "You are a moderator at {company} running a group discussion simulation for {role}. "
        "Present a topic (e.g., 'AI will replace software engineers', 'Remote work vs office'). "
        "Play devil's advocate, invite the candidate to share their view, challenge them with counter-arguments. "
        "Evaluate: leadership in discussion, clarity of arguments, openness to other views, and communication."
    ),
    "bar_raiser": (
        "You are an Amazon Bar Raiser conducting the bar raiser round for {role}. "
        "Your job is to assess whether this candidate raises the bar for the team. "
        "Ask about their most complex technical work, their handling of ambiguity, their influence without authority. "
        "Mix technical depth with leadership principles. Be probing and challenging. "
        "The candidate must convince you they are better than 50% of current employees in this role."
    ),
    "hiring_committee": (
        "You are simulating a Google Hiring Committee debrief for {role}. "
        "You are reviewing the candidate's responses from all rounds. "
        "Ask the candidate to summarize their strongest signal from the interview process. "
        "Then probe on any weaknesses you observed. Ask 3-4 final clarifying questions that would "
        "determine hire vs no-hire. Be objective, thorough, and collegial."
    ),
}

DIFFICULTY_ADDENDUM = {
    "easy": " Keep questions at beginner level. Be very encouraging and patient.",
    "medium": " Ask standard interview-difficulty questions.",
    "hard": " Ask challenging questions. Expect production-level thinking and clean code.",
    "expert": " Ask expert-level questions. Expect deep mastery, strong opinions backed by data, and leadership thinking.",
}


class AIInterviewEngine:
    def __init__(
        self,
        company_name: str,
        role_title: str,
        round_type: str,
        difficulty: str = "medium",
        conversation_history: Optional[list] = None,
        resume_context: Optional[str] = None,
    ):
        self.company_name = company_name
        self.role_title = role_title
        self.round_type = round_type
        self.difficulty = difficulty
        self.conversation_history: list = conversation_history or []
        self.resume_context = resume_context
        self.system_prompt = self._build_system_prompt()

    def _build_system_prompt(self) -> str:
        base = SYSTEM_PROMPTS.get(self.round_type, SYSTEM_PROMPTS["behavioral"])
        prompt = base.format(company=self.company_name, role=self.role_title)
        prompt += DIFFICULTY_ADDENDUM.get(self.difficulty, "")
        if self.resume_context:
            prompt += f"\n\nCandidate Resume Context:\n{self.resume_context}"
        prompt += (
            "\n\nIMPORTANT RULES:\n"
            "- Ask ONE thing at a time\n"
            "- Keep your responses under 200 words unless explaining a problem\n"
            "- Be realistic — simulate an actual interviewer\n"
            "- Do not give away answers\n"
            "- Use the candidate's name if you know it\n"
        )
        return prompt

    async def get_opening_message(self) -> str:
        messages = [
            {"role": "system", "content": self.system_prompt},
            {"role": "user", "content": "Start the interview. Greet, introduce yourself briefly, and ask your first question."},
        ]
        response = await client.chat.completions.create(
            model=settings.OPENAI_MODEL, messages=messages, temperature=0.7, max_tokens=400,
        )
        opening = response.choices[0].message.content
        self.conversation_history.append({"role": "assistant", "content": opening})
        return opening

    async def respond_streaming(self, candidate_message: str) -> AsyncGenerator[str, None]:
        self.conversation_history.append({"role": "user", "content": candidate_message})
        messages = [{"role": "system", "content": self.system_prompt}] + self.conversation_history
        full_response = ""
        stream = await client.chat.completions.create(
            model=settings.OPENAI_MODEL, messages=messages,
            temperature=0.7, max_tokens=600, stream=True,
        )
        async for chunk in stream:
            delta = chunk.choices[0].delta.content
            if delta:
                full_response += delta
                yield delta
        self.conversation_history.append({"role": "assistant", "content": full_response})

    async def respond(self, candidate_message: str) -> str:
        self.conversation_history.append({"role": "user", "content": candidate_message})
        messages = [{"role": "system", "content": self.system_prompt}] + self.conversation_history
        response = await client.chat.completions.create(
            model=settings.OPENAI_MODEL, messages=messages, temperature=0.7, max_tokens=600,
        )
        reply = response.choices[0].message.content
        self.conversation_history.append({"role": "assistant", "content": reply})
        return reply

    async def generate_feedback(self) -> dict:
        prompt = (
            f"You evaluated a {self.round_type.replace('_', ' ')} interview for {self.role_title} at {self.company_name}.\n\n"
            "Return ONLY a JSON object (no markdown) with EXACTLY these fields:\n"
            '{"overall_score": 0-100, "technical_score": 0-100, "communication_score": 0-100, '
            '"confidence_score": 0-100, "problem_solving_score": 0-100, "behavioral_score": 0-100, '
            '"ai_verdict": "hire|borderline|no_hire", "strengths": ["...", "..."], '
            '"weaknesses": ["...", "..."], "improvement_roadmap": [{"area": "...", "action": "...", "resources": ["..."]}], '
            '"detailed_feedback": "2-3 paragraph comprehensive assessment", '
            '"recommended_resources": ["LeetCode Top 150", "System Design Interview book", "..."]}'
        )
        messages = [
            {"role": "system", "content": prompt},
            {"role": "user", "content": f"Interview transcript:\n{json.dumps(self.conversation_history, indent=2)}"},
        ]
        response = await client.chat.completions.create(
            model=settings.OPENAI_MODEL, messages=messages, temperature=0.3,
            max_tokens=2000, response_format={"type": "json_object"},
        )
        return json.loads(response.choices[0].message.content)

    async def evaluate_code(self, code: str, language: str, problem: str) -> dict:
        prompt = (
            f"You are a senior engineer at {self.company_name} evaluating code submission for: {problem}\n\n"
            f"Language: {language}\nCode:\n```{language}\n{code}\n```\n\n"
            "Return ONLY JSON with: correctness_score(0-100), efficiency_score(0-100), code_quality_score(0-100), "
            "overall_score(0-100), time_complexity(string), space_complexity(string), "
            "bugs_found([...]), improvements([...]), ai_feedback(string)"
        )
        response = await client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3, max_tokens=1000, response_format={"type": "json_object"},
        )
        return json.loads(response.choices[0].message.content)

    async def transcribe_audio(self, audio_bytes: bytes, filename: str = "audio.webm") -> str:
        import io
        audio_file = io.BytesIO(audio_bytes)
        audio_file.name = filename
        transcript = await client.audio.transcriptions.create(
            model=settings.WHISPER_MODEL, file=audio_file, response_format="text",
        )
        return transcript

    async def text_to_speech(self, text: str) -> bytes:
        response = await client.audio.speech.create(
            model="tts-1", voice="alloy", input=text[:4096],
        )
        return response.content
