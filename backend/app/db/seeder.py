"""
LoopPrep AI - Database Seeder
Seeds all 13 companies with roles and interview pipelines on first startup
"""
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.models import Company, Role, InterviewPipeline, InterviewStage, CompanyTier, RoundType
from data.companies.seed_data import COMPANIES_DATA
import structlog

logger = structlog.get_logger()


async def seed_companies(session: AsyncSession) -> None:
    result = await session.execute(select(Company).limit(1))
    if result.scalar_one_or_none():
        return  # Already seeded

    logger.info("Seeding company data...")

    tier_map = {
        "faang": CompanyTier.FAANG,
        "tier1": CompanyTier.TIER1,
        "tier2": CompanyTier.TIER2,
        "service": CompanyTier.SERVICE,
        "consulting": CompanyTier.CONSULTING,
        "finance": CompanyTier.FINANCE,
        "startup": CompanyTier.STARTUP,
    }

    round_map = {
        "resume_screening": RoundType.RESUME_SCREENING,
        "online_assessment": RoundType.ONLINE_ASSESSMENT,
        "dsa_coding": RoundType.DSA_CODING,
        "low_level_design": RoundType.LOW_LEVEL_DESIGN,
        "high_level_design": RoundType.HIGH_LEVEL_DESIGN,
        "behavioral": RoundType.BEHAVIORAL,
        "project_deep_dive": RoundType.PROJECT_DEEP_DIVE,
        "leadership_principles": RoundType.LEADERSHIP_PRINCIPLES,
        "hr": RoundType.HR,
        "case_study": RoundType.CASE_STUDY,
        "group_discussion": RoundType.GROUP_DISCUSSION,
        "bar_raiser": RoundType.BAR_RAISER,
        "hiring_committee": RoundType.HIRING_COMMITTEE,
    }

    for cd in COMPANIES_DATA:
        company = Company(
            name=cd["name"], slug=cd["slug"],
            tier=tier_map[cd["tier"]],
            industry=cd.get("industry"),
            headquarters=cd.get("headquarters"),
            website=cd.get("website"),
            description=cd.get("description"),
            difficulty_rating=cd.get("difficulty_rating", 3.0),
        )
        session.add(company)
        await session.flush()

        for rd in cd.get("roles", []):
            role = Role(
                company_id=company.id,
                title=rd["title"], slug=rd["slug"],
                level=rd.get("level"),
                required_skills=rd.get("required_skills", []),
                preferred_skills=rd.get("preferred_skills", []),
                avg_package_lpa=rd.get("avg_package_lpa"),
            )
            session.add(role)
            await session.flush()

            pd = rd.get("pipeline", {})
            pipeline = InterviewPipeline(
                role_id=role.id,
                name=pd.get("name", f"{cd['name']} Pipeline"),
                is_default=True,
            )
            session.add(pipeline)
            await session.flush()

            for stage_data in pd.get("stages", []):
                stage = InterviewStage(
                    pipeline_id=pipeline.id,
                    name=stage_data["name"],
                    round_type=round_map[stage_data["round_type"]],
                    order=stage_data["order"],
                    duration_minutes=stage_data.get("duration_minutes", 60),
                    is_eliminatory=stage_data.get("is_eliminatory", True),
                )
                session.add(stage)

    await session.commit()
    logger.info("Company seeding complete", count=len(COMPANIES_DATA))
