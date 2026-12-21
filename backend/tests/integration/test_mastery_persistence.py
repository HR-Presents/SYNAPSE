import asyncio

import pytest
from fastapi import HTTPException
from sqlalchemy import inspect

from app.database.connection import Database
from app.engines.diagnostics.scoring import DiagnosticEngine
from app.engines.mastery.engine import MasteryEngine
from app.models.session import LearningSession
from app.repositories.mastery import MasteryRepository
from app.schemas.diagnostics import DiagnosticAnswer
from app.schemas.mastery import (
    MasteryAnswer,
    MasteryStart,
    MasterySubmit,
)
from app.services.diagnostics import DiagnosticService
from app.services.mastery import MasteryService

TOPIC = "linux-fundamentals"


@pytest.fixture
async def database(tmp_path):
    url = f"sqlite+aiosqlite:///{tmp_path / 'mastery.db'}"
    db = Database(url)

    await db.initialize()

    try:
        yield db
    finally:
        await db.close()


async def create_session(db, complete=True):
    async with db.sessions() as connection:
        record = LearningSession(
            topic_id=TOPIC,
            status="created",
        )

        connection.add(record)
        await connection.commit()
        await connection.refresh(record)

        session_id = record.id

        if complete:
            diagnostics = DiagnosticService(connection)

            diagnostic_assessment = await diagnostics.start(session_id)
            displayed_questions = {
                question.id: question
                for question in diagnostic_assessment.questions
            }

            engine = DiagnosticEngine(TOPIC)

            for question in engine.questions.values():
                await diagnostics.submit(
                    DiagnosticAnswer(
                        session_id=session_id,
                        question_id=question.id,
                        selected_index=displayed_questions[question.id].options.index(
                            question.options[question.correct_index]
                        ),
                        confidence=0.95,
                    )
                )

        return session_id


async def start(db, session_id, concept="linux.os"):
    async with db.sessions() as connection:
        return await MasteryService(connection).start(
            MasteryStart(
                session_id=session_id,
                concept_id=concept,
            )
        )


def payload(assessment, correct_count=5):
    from app.curriculum.mastery import get_mastery_questions

    bank = {
        question.id: question
        for question in get_mastery_questions(
            TOPIC,
            assessment.concept_id,
        )
    }

    answers = []

    for index, question in enumerate(assessment.questions):
        original = bank[question.id]

        correct = question.options.index(original.options[original.correct_index])

        selected = correct if index < correct_count else (correct + 1) % 4

        answers.append(
            MasteryAnswer(
                question_id=question.id,
                selected_index=selected,
            )
        )

    return MasterySubmit(
        session_id=assessment.session_id,
        attempt_id=assessment.attempt_id,
        answers=answers,
    )


async def submit(db, assessment, correct_count=5):
    async with db.sessions() as connection:
        return await MasteryService(connection).submit(
            payload(assessment, correct_count)
        )


async def mastered(db, session_id):
    async with db.sessions() as connection:
        return await MasteryRepository(connection).mastered(session_id)


async def test_table_registered(database):
    async with database.engine.connect() as connection:
        tables = await connection.run_sync(lambda sync: inspect(sync).get_table_names())

    assert "mastery_attempts" in tables


async def test_diagnostics_required(database):
    session = await create_session(
        database,
        complete=False,
    )

    with pytest.raises(HTTPException) as error:
        await start(database, session)

    assert error.value.status_code == 409


async def test_unknown_session(database):
    with pytest.raises(HTTPException) as error:
        await start(database, "unknown")

    assert error.value.status_code == 404


async def test_unknown_concept(database):
    session = await create_session(database)

    with pytest.raises(HTTPException) as error:
        await start(database, session, "net.dns")

    assert error.value.status_code == 404


async def test_prerequisites_required(database):
    session = await create_session(database)

    with pytest.raises(HTTPException) as error:
        await start(database, session, "linux.permissions")

    assert error.value.status_code == 409


async def test_resume_active_attempt(database):
    session = await create_session(database)

    first = await start(database, session)
    second = await start(database, session)

    assert first == second


async def test_concurrent_start(database):
    session = await create_session(database)

    first, second = await asyncio.gather(
        start(database, session),
        start(database, session),
    )

    assert first == second


async def test_pass_persists(database):
    session = await create_session(database)
    assessment = await start(database, session)

    result = await submit(database, assessment, 4)

    assert result.mastery_verified
    assert await mastered(database, session) == {"linux.os"}

    async with database.sessions() as connection:
        stored = await MasteryService(connection).result(
            session,
            assessment.attempt_id,
        )

    assert stored == result


async def test_failed_attempt_does_not_unlock(database):
    session = await create_session(database)
    assessment = await start(database, session)

    result = await submit(database, assessment, 3)

    assert not result.mastery_verified
    assert await mastered(database, session) == set()

    with pytest.raises(HTTPException) as error:
        await start(database, session, "linux.shell")

    assert error.value.status_code == 409


async def test_retry_after_failure(database):
    session = await create_session(database)
    first = await start(database, session)

    await submit(database, first, 2)

    second = await start(database, session)

    assert first.attempt_id != second.attempt_id

    result = await submit(database, second)

    assert result.mastery_verified


async def test_replay_rejected(database):
    session = await create_session(database)
    assessment = await start(database, session)

    await submit(database, assessment)

    with pytest.raises(HTTPException) as error:
        await submit(database, assessment)

    assert error.value.status_code == 409


async def test_concurrent_submission(database):
    session = await create_session(database)
    assessment = await start(database, session)

    outcomes = await asyncio.gather(
        submit(database, assessment),
        submit(database, assessment),
        return_exceptions=True,
    )

    failures = [item for item in outcomes if isinstance(item, HTTPException)]

    successes = [item for item in outcomes if not isinstance(item, BaseException)]

    assert len(failures) == 1
    assert failures[0].status_code == 409
    assert len(successes) == 1
    assert successes[0].mastery_verified


async def test_session_isolation(database):
    first = await create_session(database)
    second = await create_session(database)

    assessment = await start(database, first)

    forged = payload(assessment).model_copy(update={"session_id": second})

    async with database.sessions() as connection:
        with pytest.raises(HTTPException) as error:
            await MasteryService(connection).submit(forged)

    assert error.value.status_code == 404
    assert await mastered(database, second) == set()


async def test_invalid_submission_rolls_back(database):
    session = await create_session(database)
    assessment = await start(database, session)

    invalid = payload(assessment)
    invalid.answers[1] = invalid.answers[0]

    async with database.sessions() as connection:
        with pytest.raises(HTTPException) as error:
            await MasteryService(connection).submit(invalid)

    assert error.value.status_code == 400

    resumed = await start(database, session)

    assert resumed == assessment

    result = await submit(database, resumed)

    assert result.mastery_verified


async def test_verified_prerequisite_unlocks(database):
    session = await create_session(database)
    assessment = await start(database, session)

    await submit(database, assessment)

    unlocked = await start(
        database,
        session,
        "linux.shell",
    )

    assert unlocked.concept_id == "linux.shell"


async def test_mastered_concept_cannot_restart(database):
    session = await create_session(database)
    assessment = await start(database, session)

    await submit(database, assessment)

    with pytest.raises(HTTPException) as error:
        await start(database, session)

    assert error.value.status_code == 409


async def test_incomplete_result_hidden(database):
    session = await create_session(database)
    assessment = await start(database, session)

    async with database.sessions() as connection:
        with pytest.raises(HTTPException) as error:
            await MasteryService(connection).result(
                session,
                assessment.attempt_id,
            )

    assert error.value.status_code == 409


async def test_full_curriculum_completion(database):
    session = await create_session(database)
    engine = MasteryEngine(TOPIC)

    for concept in engine.knowledge.learning_order():
        assessment = await start(
            database,
            session,
            concept,
        )

        result = await submit(database, assessment)

        assert result.mastery_verified

    assert await mastered(database, session) == set(engine.knowledge.concepts)

    async with database.sessions() as connection:
        record = await connection.get(
            LearningSession,
            session,
        )

        assert record.status == "completed"


async def test_restart_preserves_attempt(tmp_path):
    url = f"sqlite+aiosqlite:///{tmp_path / 'restart.db'}"

    first = Database(url)
    await first.initialize()

    try:
        session = await create_session(first)
        assessment = await start(first, session)
    finally:
        await first.close()

    second = Database(url)
    await second.initialize()

    try:
        resumed = await start(second, session)

        assert resumed == assessment

        result = await submit(second, resumed)

        assert result.mastery_verified
    finally:
        await second.close()

    third = Database(url)
    await third.initialize()

    try:
        assert await mastered(third, session) == {"linux.os"}

        async with third.sessions() as connection:
            stored = await MasteryService(connection).result(
                session,
                assessment.attempt_id,
            )

        assert stored == result
    finally:
        await third.close()


async def test_restart_preserves_mastered_knowledge_graph(tmp_path):
    url = f"sqlite+aiosqlite:///{tmp_path / 'knowledge_restart.db'}"

    first = Database(url)
    await first.initialize()

    try:
        session = await create_session(first)
        assessment = await start(first, session)
        result = await submit(first, assessment)

        assert result.mastery_verified
    finally:
        await first.close()

    second = Database(url)
    await second.initialize()

    try:
        mastered_concepts = await mastered(second, session)

        engine = MasteryEngine(TOPIC).knowledge
        graph = engine.snapshot(mastered=mastered_concepts)

        nodes = {node.id: node for node in graph.nodes}

        assert nodes["linux.os"].status == "mastered"
        assert nodes["linux.os"].mastery == 1.0

        assert nodes["linux.shell"].status != "mastered"

    finally:
        await second.close()
