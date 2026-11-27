using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NeetPrepAI.Core.DTOs;
using NeetPrepAI.Core.Entities;
using NeetPrepAI.Core.Enums;
using NeetPrepAI.Core.Interfaces;
using NeetPrepAI.Infrastructure.Data;

namespace NeetPrepAI.Api.Controllers;

[ApiController]
[Route("api/tests")]
[Authorize]
public class TestsController(AppDbContext db, IS3Service s3, IHttpClientFactory httpClientFactory, IConfiguration config) : ControllerBase
{
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    [HttpGet]
    public async Task<ActionResult<List<MockTestDto>>> List()
    {
        var tests = await db.MockTests
            .Include(t => t.MockTestQuestions).ThenInclude(mq => mq.Question)
            .OrderByDescending(t => t.CreatedAt)
            .ToListAsync();
        return Ok(await MapManyAsync(tests));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<MockTestDto>> Get(Guid id)
    {
        var test = await db.MockTests
            .Include(t => t.MockTestQuestions).ThenInclude(mq => mq.Question)
            .FirstOrDefaultAsync(t => t.Id == id);
        return test is null ? NotFound() : Ok(await MapAsync(test));
    }

    [HttpPost("generate")]
    public async Task<ActionResult<MockTestDto>> Generate(GenerateTestRequest req)
    {
        if (req.QuestionCount < 1 || req.QuestionCount > 100)
            return BadRequest("QuestionCount must be between 1 and 100.");

        var subject = (Subject)req.Subject;
        var testType = Enum.TryParse<TestType>(req.TestType, true, out var tt) ? tt : TestType.Custom;

        List<Question> questions;

        // IncorrectQuestions: reuse existing questions the student got wrong
        if (testType == TestType.IncorrectQuestions)
        {
            var incorrectIds = req.IncorrectQuestionIds ?? [];
            if (incorrectIds.Count == 0)
            {
                // Auto-fetch from mistake entries
                incorrectIds = await db.MistakeEntries
                    .Where(m => m.UserId == UserId && !m.IsResolved)
                    .Select(m => m.QuestionId)
                    .Distinct()
                    .Take(req.QuestionCount)
                    .ToListAsync();
            }
            questions = await db.Questions
                .Where(q => incorrectIds.Contains(q.Id))
                .Take(req.QuestionCount)
                .ToListAsync();
            if (questions.Count == 0)
                return BadRequest("No incorrect questions found. Attempt some tests first.");
        }
        else
        {
            // AI-generated path (all other types)
            var aiBaseUrl = config["AiService:BaseUrl"] ?? "http://localhost:8001";
            var client = httpClientFactory.CreateClient("ai");
            var jwtToken = Request.Headers.Authorization.ToString().Replace("Bearer ", "");
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", jwtToken);

            // For WeakTopic: derive chapter from student's worst chapter
            var chapter = req.Chapter;
            if (testType == TestType.WeakTopic && string.IsNullOrWhiteSpace(chapter))
            {
                var weakChapter = await db.AttemptQuestionMetrics
                    .Include(m => m.Question)
                    .Where(m => m.Attempt.UserId == UserId && !m.WasCorrect)
                    .GroupBy(m => m.Question.Chapter)
                    .OrderByDescending(g => g.Count())
                    .Select(g => g.Key)
                    .FirstOrDefaultAsync();
                chapter = weakChapter;
            }

            var aiPayload = JsonSerializer.Serialize(new
            {
                subject = req.Subject,
                chapter,
                count = req.QuestionCount,
                difficulty = req.Difficulty ?? "Mixed",
                test_type = testType.ToString(),
            });

            var aiResponse = await client.PostAsync(
                $"{aiBaseUrl}/generate-questions",
                new StringContent(aiPayload, Encoding.UTF8, "application/json"));

            if (!aiResponse.IsSuccessStatusCode)
                return StatusCode(502, "AI service failed to generate questions.");

            var aiJson = await aiResponse.Content.ReadAsStringAsync();
            var aiResult = JsonSerializer.Deserialize<AiGenerateResponse>(aiJson, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

            if (aiResult?.Questions is null || aiResult.Questions.Count == 0)
                return BadRequest("AI returned no questions.");

            questions = aiResult.Questions.Select(q => new Question
            {
                Subject = subject,
                Chapter = q.Chapter ?? chapter ?? subject.ToString(),
                Text = q.Text,
                Options = q.Options,
                CorrectOption = q.CorrectOption,
                CorrectOptions = q.CorrectOptions ?? [],
                QuestionType = (q.CorrectOptions != null && q.CorrectOptions.Count > 1) ? "MCQ" : "SCQ",
                Explanation = q.Explanation,
            }).ToList();

            db.Questions.AddRange(questions);
        }

        var typeLabel = testType switch
        {
            TestType.WeakTopic => "Weak Topic",
            TestType.IncorrectQuestions => "Incorrect Qs",
            TestType.FullSyllabus => "Full Syllabus",
            TestType.SubjectWise => subject.ToString(),
            TestType.AiatsPrep => "AIATS Prep",
            _ => string.IsNullOrWhiteSpace(req.Chapter) ? "Full Subject" : req.Chapter,
        };
        var title = $"{subject} – {typeLabel} ({questions.Count} Qs)";

        var test = new MockTest
        {
            Title = title,
            DurationMinutes = req.DurationMinutes,
            Difficulty = req.Difficulty,
            TestType = testType.ToString(),
            MockTestQuestions = questions.Select((q, i) => new MockTestQuestion
            {
                Question = q,
                Order = i,
            }).ToList(),
        };

        db.MockTests.Add(test);
        await db.SaveChangesAsync();

        var saved = await db.MockTests
            .Include(t => t.MockTestQuestions).ThenInclude(mq => mq.Question)
            .FirstAsync(t => t.Id == test.Id);

        return Ok(await MapAsync(saved));
    }

    [HttpPost("upload-paper")]
    public async Task<ActionResult<UploadPaperResultDto>> UploadPaper([FromForm] IFormFile file, [FromForm] string testCode)
    {
        if (file.Length == 0) return BadRequest("No file uploaded.");

        var aiBaseUrl = config["AiService:BaseUrl"] ?? "http://localhost:8001";
        var client = httpClientFactory.CreateClient("ai");
        var jwtToken = Request.Headers.Authorization.ToString().Replace("Bearer ", "");
        client.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", jwtToken);

        using var form = new MultipartFormDataContent();
        using var stream = file.OpenReadStream();
        var fileContent = new StreamContent(stream);
        fileContent.Headers.ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue(file.ContentType);
        form.Add(fileContent, "file", file.FileName);
        form.Add(new StringContent(testCode), "test_code");

        var aiResponse = await client.PostAsync($"{aiBaseUrl}/extract-paper", form);
        if (!aiResponse.IsSuccessStatusCode)
        {
            var err = await aiResponse.Content.ReadAsStringAsync();
            return StatusCode(502, $"AI extraction failed: {err}");
        }

        var aiJson = await aiResponse.Content.ReadAsStringAsync();
        var aiResult = JsonSerializer.Deserialize<AiExtractResponse>(aiJson, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
        if (aiResult?.Questions is null || aiResult.Questions.Count == 0)
            return BadRequest("No questions extracted from the paper.");

        var subjectMap = new Dictionary<string, Subject>(StringComparer.OrdinalIgnoreCase)
        {
            ["Physics"] = Subject.Physics, ["Chemistry"] = Subject.Chemistry,
            ["Biology"] = Subject.Biology, ["Botany"] = Subject.Biology, ["Zoology"] = Subject.Biology,
        };

        var questions = aiResult.Questions.Select(q => new Question
        {
            Subject = subjectMap.TryGetValue(q.Subject, out var s) ? s : Subject.Biology,
            Chapter = q.Chapter,
            Text = q.Text,
            Options = q.Options,
            CorrectOption = q.CorrectOption,
            CorrectOptions = q.CorrectOptions ?? [q.CorrectOption],
            QuestionType = (q.CorrectOptions != null && q.CorrectOptions.Count > 1) ? "MCQ" : "SCQ",
            Explanation = q.Explanation,
            SourceTestCode = testCode,
        }).ToList();

        db.Questions.AddRange(questions);
        await db.SaveChangesAsync();

        return Ok(new UploadPaperResultDto(testCode, questions.Count,
            questions.Select(q => new QuestionDto(q.Id, q.Subject, q.Chapter, q.Text, q.Options,
                q.CorrectOption, q.CorrectOptions, q.QuestionType, q.Explanation, null)).ToList()));
    }

    [HttpGet("paper/{testCode}")]
    public async Task<ActionResult<UploadPaperResultDto>> GetPaperQuestions(string testCode)
    {
        var questions = await db.Questions
            .Where(q => q.SourceTestCode == testCode)
            .OrderBy(q => q.CreatedAt)
            .ToListAsync();
        if (questions.Count == 0) return NotFound();
        return Ok(new UploadPaperResultDto(testCode, questions.Count,
            questions.Select(q => new QuestionDto(q.Id, q.Subject, q.Chapter, q.Text, q.Options,
                q.CorrectOption, q.CorrectOptions, q.QuestionType, q.Explanation, null)).ToList()));
    }

    [HttpPost("paper/{testCode}/mock-test")]
    public async Task<ActionResult<MockTestDto>> CreateMockFromPaper(string testCode, [FromBody] PaperMockRequest req)
    {
        var questions = await db.Questions
            .Where(q => q.SourceTestCode == testCode)
            .ToListAsync();
        if (questions.Count == 0) return NotFound("No questions found for this test code. Upload the paper first.");

        // Filter by subject if specified
        if (req.Subject.HasValue)
            questions = questions.Where(q => q.Subject == (Subject)req.Subject.Value).ToList();

        if (questions.Count == 0) return BadRequest("No questions found for the selected subject.");

        var test = new MockTest
        {
            Title = $"{testCode} – {(req.Subject.HasValue ? ((Subject)req.Subject.Value).ToString() : "Full")} Paper Mock",
            DurationMinutes = req.DurationMinutes,
            TestType = "AiatsPrep",
            MockTestQuestions = questions.Select((q, i) => new MockTestQuestion { Question = q, Order = i }).ToList(),
        };
        db.MockTests.Add(test);
        await db.SaveChangesAsync();

        var saved = await db.MockTests
            .Include(t => t.MockTestQuestions).ThenInclude(mq => mq.Question)
            .FirstAsync(t => t.Id == test.Id);
        return Ok(await MapAsync(saved));
    }

    private record AiGenerateResponse(List<AiQuestion> Questions);
    private record AiQuestion(string Text, List<string> Options, int CorrectOption, List<int>? CorrectOptions, string Explanation, string? Chapter);
    private record AiExtractResponse(string TestCode, List<AiExtractedQuestion> Questions);
    private record AiExtractedQuestion(int QuestionNumber, string Subject, string Chapter, string Text, List<string> Options, int CorrectOption, List<int>? CorrectOptions, string QuestionType, string Explanation);

    [HttpPost("{id:guid}/submit")]
    public async Task<ActionResult<TestResultDto>> Submit(Guid id, SubmitTestRequest req)
    {
        var test = await db.MockTests
            .Include(t => t.MockTestQuestions).ThenInclude(mq => mq.Question)
            .FirstOrDefaultAsync(t => t.Id == id);
        if (test is null) return NotFound();

        // Duplicate submission guard
        var existing = await db.TestAttempts
            .Where(a => a.MockTestId == id && a.UserId == UserId)
            .OrderByDescending(a => a.SubmittedAt)
            .FirstOrDefaultAsync();
        if (existing is not null && (DateTime.UtcNow - existing.SubmittedAt).TotalSeconds < 10)
            return Conflict("Duplicate submission detected.");

        var questions = test.MockTestQuestions.OrderBy(mq => mq.Order).Select(mq => mq.Question).ToList();
        var total = questions.Count;

        // NEET marking: +4 correct, -1 wrong, 0 skipped
        // MCQ: all correct selected = +4, any wrong selected = -1, else 0
        int correctCount = 0, incorrectCount = 0, skippedCount = 0;
        foreach (var q in questions)
        {
            if (q.QuestionType == "MCQ")
            {
                var mcqAns = req.McqAnswers != null && req.McqAnswers.TryGetValue(q.Id, out var ma) ? ma : null;
                if (mcqAns == null || mcqAns.Count == 0) { skippedCount++; continue; }
                var correct = q.CorrectOptions.OrderBy(x => x).ToList();
                var given = mcqAns.OrderBy(x => x).ToList();
                if (given.SequenceEqual(correct)) correctCount++;
                else incorrectCount++;
            }
            else
            {
                if (!req.Answers.TryGetValue(q.Id, out var ans))
                    skippedCount++;
                else if (ans == q.CorrectOption)
                    correctCount++;
                else
                    incorrectCount++;
            }
        }
        var rawScore = (correctCount * 4) - (incorrectCount * 1);
        var maxScore = total * 4;

        var startedAt = req.StartedAt == default ? DateTime.UtcNow.AddMinutes(-test.DurationMinutes) : req.StartedAt.ToUniversalTime();
        var submittedAt = DateTime.UtcNow;
        var durationSeconds = (int)(submittedAt - startedAt).TotalSeconds;

        var attempt = new TestAttempt
        {
            MockTestId = id,
            UserId = UserId,
            Answers = req.Answers,
            MarkedForReview = req.MarkedForReview ?? [],
            Score = rawScore,
            CorrectCount = correctCount,
            IncorrectCount = incorrectCount,
            SkippedCount = skippedCount,
            StartedAt = startedAt,
            SubmittedAt = submittedAt,
        };

        db.TestAttempts.Add(attempt);
        await db.SaveChangesAsync();

        // Per-question metrics
        var metrics = questions.Select((q, i) =>
        {
            bool wasAnswered, isCorrect;
            int? givenAnswer = null;
            if (q.QuestionType == "MCQ")
            {
                var mcqAns = req.McqAnswers != null && req.McqAnswers.TryGetValue(q.Id, out var ma) ? ma : null;
                wasAnswered = mcqAns != null && mcqAns.Count > 0;
                isCorrect = wasAnswered && mcqAns!.OrderBy(x => x).SequenceEqual(q.CorrectOptions.OrderBy(x => x));
            }
            else
            {
                req.Answers.TryGetValue(q.Id, out var ans);
                wasAnswered = req.Answers.ContainsKey(q.Id);
                isCorrect = wasAnswered && ans == q.CorrectOption;
                givenAnswer = wasAnswered ? ans : null;
            }
            var timeSpent = req.QuestionTimings?.TryGetValue(q.Id, out var t) == true ? t : 0;
            return new AttemptQuestionMetric
            {
                AttemptId = attempt.Id,
                QuestionId = q.Id,
                TimeSpentSeconds = timeSpent,
                WasMarkedForReview = req.MarkedForReview?.Contains(q.Id) ?? false,
                WasAnswered = wasAnswered,
                WasCorrect = isCorrect,
                GivenAnswer = givenAnswer,
            };
        }).ToList();

        db.AttemptQuestionMetrics.AddRange(metrics);

        // Auto-save mistakes
        var mistakes = questions
            .Where(q =>
            {
                if (q.QuestionType == "MCQ")
                {
                    var mcqAns = req.McqAnswers != null && req.McqAnswers.TryGetValue(q.Id, out var ma) ? ma : null;
                    return mcqAns != null && mcqAns.Count > 0 &&
                           !mcqAns.OrderBy(x => x).SequenceEqual(q.CorrectOptions.OrderBy(x => x));
                }
                return req.Answers.TryGetValue(q.Id, out var ans) && ans != q.CorrectOption;
            })
            .Select(q => new MistakeEntry
            {
                UserId = UserId,
                QuestionId = q.Id,
                TestAttemptId = attempt.Id,
                GivenAnswer = req.Answers.TryGetValue(q.Id, out var a) ? a : -1,
                Category = ClassifyMistake(q, req.QuestionTimings?.TryGetValue(q.Id, out var t) == true ? t : 0),
            }).ToList();

        if (mistakes.Count > 0)
            db.MistakeEntries.AddRange(mistakes);

        await db.SaveChangesAsync();

        // Build rich result
        var pct = total > 0 ? Math.Round((double)rawScore / maxScore * 100, 1) : 0;
        var avgTime = metrics.Count > 0 ? Math.Round(metrics.Average(m => m.TimeSpentSeconds), 1) : 0;

        // Subject breakdown
        var subjectBreakdown = questions
            .GroupBy(q => q.Subject)
            .Select(g =>
            {
                var c = g.Count(q => req.Answers.TryGetValue(q.Id, out var a) && a == q.CorrectOption);
                var w = g.Count(q => req.Answers.TryGetValue(q.Id, out var a) && a != q.CorrectOption);
                var s = g.Count(q => !req.Answers.ContainsKey(q.Id));
                var score = (c * 4) - w;
                return new SubjectBreakdownDto(g.Key.ToString(), g.Count(), c, w, s,
                    g.Count() > 0 ? Math.Round((double)c / g.Count() * 100, 1) : 0, score);
            }).ToList();

        // Chapter breakdown
        var chapterBreakdown = questions
            .GroupBy(q => new { q.Chapter, q.Subject })
            .Select(g =>
            {
                var c = g.Count(q => req.Answers.TryGetValue(q.Id, out var a) && a == q.CorrectOption);
                var w = g.Count(q => req.Answers.TryGetValue(q.Id, out var a) && a != q.CorrectOption);
                var s = g.Count(q => !req.Answers.ContainsKey(q.Id));
                var acc = g.Count() > 0 ? Math.Round((double)c / g.Count() * 100, 1) : 0;
                var status = acc >= 70 ? "Strong" : acc >= 40 ? "Average" : "Weak";
                return new ChapterBreakdownDto(g.Key.Chapter, g.Key.Subject.ToString(), g.Count(), c, w, s, acc, status);
            }).OrderBy(c => c.Accuracy).ToList();

        // Question reviews
        var questionReviews = questions.Select((q, i) =>
        {
            bool wasAnswered, isCorrect;
            int? givenAnswer = null;
            List<int>? givenAnswers = null;
            if (q.QuestionType == "MCQ")
            {
                var mcqAns = req.McqAnswers != null && req.McqAnswers.TryGetValue(q.Id, out var ma) ? ma : null;
                wasAnswered = mcqAns != null && mcqAns.Count > 0;
                isCorrect = wasAnswered && mcqAns!.OrderBy(x => x).SequenceEqual(q.CorrectOptions.OrderBy(x => x));
                givenAnswers = mcqAns;
            }
            else
            {
                req.Answers.TryGetValue(q.Id, out var given);
                wasAnswered = req.Answers.ContainsKey(q.Id);
                isCorrect = wasAnswered && given == q.CorrectOption;
                givenAnswer = wasAnswered ? given : null;
            }
            var timeSpent = req.QuestionTimings?.TryGetValue(q.Id, out var t) == true ? t : 0;
            var category = !wasAnswered ? "Skipped" : isCorrect ? "Correct" : "Conceptual";
            return new QuestionReviewDto(
                q.Id, i + 1, q.Subject.ToString(), q.Chapter, q.Text, q.Options,
                q.CorrectOption, q.CorrectOptions, q.QuestionType,
                givenAnswer, givenAnswers, isCorrect, !wasAnswered,
                req.MarkedForReview?.Contains(q.Id) ?? false, timeSpent, q.Explanation, category);
        }).ToList();

        // Slow questions (top 3 by time, only incorrect/skipped)
        var slowQuestions = metrics
            .Where(m => !m.WasCorrect)
            .OrderByDescending(m => m.TimeSpentSeconds)
            .Take(3)
            .Select(m =>
            {
                var q = questions.First(q => q.Id == m.QuestionId);
                var idx = questions.IndexOf(q);
                return new TimeOutlierDto(q.Id, idx + 1, q.Chapter, m.TimeSpentSeconds, m.WasCorrect);
            }).ToList();

        return Ok(new TestResultDto(
            attempt.Id, id, test.Title, total,
            correctCount, incorrectCount, skippedCount,
            rawScore, maxScore, pct, durationSeconds, avgTime,
            subjectBreakdown, chapterBreakdown, questionReviews, slowQuestions,
            startedAt, submittedAt));
    }

    [HttpGet("attempts/me")]
    public async Task<ActionResult<List<TestAttemptDto>>> MyAttempts()
    {
        var attempts = await db.TestAttempts
            .Include(a => a.MockTest).ThenInclude(t => t.MockTestQuestions)
            .Where(a => a.UserId == UserId)
            .OrderByDescending(a => a.SubmittedAt)
            .ToListAsync();
        return Ok(attempts.Select(a => MapAttempt(a, a.MockTest.MockTestQuestions.Count)));
    }

    [HttpGet("attempts/{attemptId:guid}/result")]
    public async Task<ActionResult<TestResultDto>> GetResult(Guid attemptId)
    {
        var attempt = await db.TestAttempts
            .Include(a => a.MockTest).ThenInclude(t => t.MockTestQuestions).ThenInclude(mq => mq.Question)
            .Include(a => a.QuestionMetrics)
            .FirstOrDefaultAsync(a => a.Id == attemptId && a.UserId == UserId);

        if (attempt is null) return NotFound();

        var test = attempt.MockTest;
        var questions = test.MockTestQuestions.OrderBy(mq => mq.Order).Select(mq => mq.Question).ToList();
        var total = questions.Count;
        var maxScore = total * 4;
        var pct = maxScore > 0 ? Math.Round((double)attempt.Score / maxScore * 100, 1) : 0;
        var durationSeconds = (int)(attempt.SubmittedAt - attempt.StartedAt).TotalSeconds;
        var avgTime = attempt.QuestionMetrics.Count > 0
            ? Math.Round(attempt.QuestionMetrics.Average(m => m.TimeSpentSeconds), 1) : 0;

        var subjectBreakdown = questions
            .GroupBy(q => q.Subject)
            .Select(g =>
            {
                var c = g.Count(q => attempt.Answers.TryGetValue(q.Id, out var a) && a == q.CorrectOption);
                var w = g.Count(q => attempt.Answers.TryGetValue(q.Id, out var a) && a != q.CorrectOption);
                var s = g.Count(q => !attempt.Answers.ContainsKey(q.Id));
                return new SubjectBreakdownDto(g.Key.ToString(), g.Count(), c, w, s,
                    g.Count() > 0 ? Math.Round((double)c / g.Count() * 100, 1) : 0, (c * 4) - w);
            }).ToList();

        var chapterBreakdown = questions
            .GroupBy(q => new { q.Chapter, q.Subject })
            .Select(g =>
            {
                var c = g.Count(q => attempt.Answers.TryGetValue(q.Id, out var a) && a == q.CorrectOption);
                var w = g.Count(q => attempt.Answers.TryGetValue(q.Id, out var a) && a != q.CorrectOption);
                var s = g.Count(q => !attempt.Answers.ContainsKey(q.Id));
                var acc = g.Count() > 0 ? Math.Round((double)c / g.Count() * 100, 1) : 0;
                return new ChapterBreakdownDto(g.Key.Chapter, g.Key.Subject.ToString(), g.Count(), c, w, s, acc,
                    acc >= 70 ? "Strong" : acc >= 40 ? "Average" : "Weak");
            }).OrderBy(c => c.Accuracy).ToList();

        var questionReviews = questions.Select((q, i) =>
        {
            bool wasAnswered, isCorrect;
            int? givenAnswer = null;
            List<int>? givenAnswers = null;
            if (q.QuestionType == "MCQ")
            {
                attempt.Answers.TryGetValue(q.Id, out _);
                wasAnswered = false; isCorrect = false; // MCQ answers not stored in Answers dict
            }
            else
            {
                attempt.Answers.TryGetValue(q.Id, out var given);
                wasAnswered = attempt.Answers.ContainsKey(q.Id);
                isCorrect = wasAnswered && given == q.CorrectOption;
                givenAnswer = wasAnswered ? given : null;
            }
            var metric = attempt.QuestionMetrics.FirstOrDefault(m => m.QuestionId == q.Id);
            wasAnswered = metric?.WasAnswered ?? wasAnswered;
            isCorrect = metric?.WasCorrect ?? isCorrect;
            return new QuestionReviewDto(
                q.Id, i + 1, q.Subject.ToString(), q.Chapter, q.Text, q.Options,
                q.CorrectOption, q.CorrectOptions, q.QuestionType,
                givenAnswer, givenAnswers, isCorrect, !(metric?.WasAnswered ?? wasAnswered),
                attempt.MarkedForReview.Contains(q.Id), metric?.TimeSpentSeconds ?? 0,
                q.Explanation, !(metric?.WasAnswered ?? false) ? "Skipped" : isCorrect ? "Correct" : "Conceptual");
        }).ToList();

        var slowQuestions = attempt.QuestionMetrics
            .Where(m => !m.WasCorrect)
            .OrderByDescending(m => m.TimeSpentSeconds)
            .Take(3)
            .Select(m =>
            {
                var q = questions.First(q => q.Id == m.QuestionId);
                return new TimeOutlierDto(q.Id, questions.IndexOf(q) + 1, q.Chapter, m.TimeSpentSeconds, m.WasCorrect);
            }).ToList();

        return Ok(new TestResultDto(
            attempt.Id, test.Id, test.Title, total,
            attempt.CorrectCount, attempt.IncorrectCount, attempt.SkippedCount,
            attempt.Score, maxScore, pct, durationSeconds, avgTime,
            subjectBreakdown, chapterBreakdown, questionReviews, slowQuestions,
            attempt.StartedAt, attempt.SubmittedAt));
    }

    private static string ClassifyMistake(Question q, int timeSpentSeconds)
    {
        var text = (q.Text + " " + string.Join(" ", q.Options)).ToLower();

        // TimeManagement: spent very little time (< 10s) — likely rushed
        if (timeSpentSeconds > 0 && timeSpentSeconds < 10)
            return "TimeManagement";

        // Formula: contains formula indicators
        if (text.Contains("formula") || text.Contains("equation") ||
            System.Text.RegularExpressions.Regex.IsMatch(text, @"[a-z]\s*=\s*[a-z0-9]") ||
            text.Contains("calculate") || text.Contains("find the value") ||
            text.Contains("determine") || text.Contains("expression"))
            return "Formula";

        // Calculation: numerical with numbers
        if (System.Text.RegularExpressions.Regex.IsMatch(text, @"\d+\.?\d*\s*(m|kg|s|n|j|w|v|a|k|mol|pa|hz|nm|cm|mm)") ||
            text.Contains("numerically") || text.Contains("ratio") ||
            text.Contains("percentage") || text.Contains("how much") ||
            System.Text.RegularExpressions.Regex.IsMatch(text, @"\d{2,}"))
            return "Calculation";

        // Interpretation: assertion-reason, match, diagram-based
        if (text.Contains("assertion") || text.Contains("reason") ||
            text.Contains("match") || text.Contains("correct statement") ||
            text.Contains("incorrect statement") || text.Contains("which of the following") ||
            text.Contains("arrange") || text.Contains("order"))
            return "Interpretation";

        // Default: Conceptual
        return "Conceptual";
    }

    private static TestAttemptDto MapAttempt(TestAttempt a, int total) =>
        new(a.Id, a.MockTestId, a.UserId, a.Answers, a.Score, total,
            a.CorrectCount, a.IncorrectCount, a.SkippedCount, a.StartedAt, a.SubmittedAt);

    private async Task<MockTestDto> MapAsync(MockTest test)
    {
        var questions = new List<QuestionDto>();
        foreach (var mq in test.MockTestQuestions.OrderBy(x => x.Order))
        {
            var q = mq.Question;
            string? imageUrl = q.ImageKey is not null ? await s3.GetPresignedUrlAsync(q.ImageKey) : null;
        questions.Add(new QuestionDto(q.Id, q.Subject, q.Chapter, q.Text, q.Options, q.CorrectOption, q.CorrectOptions, q.QuestionType, q.Explanation, imageUrl));
        }
        return new MockTestDto(test.Id, test.Title, test.DurationMinutes, questions, test.CreatedAt, test.TestType, test.Difficulty);
    }

    private async Task<List<MockTestDto>> MapManyAsync(List<MockTest> tests)
    {
        var result = new List<MockTestDto>(tests.Count);
        foreach (var t in tests) result.Add(await MapAsync(t));
        return result;
    }
}
