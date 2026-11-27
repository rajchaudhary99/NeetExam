using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NeetPrepAI.Infrastructure.Data;

namespace NeetPrepAI.Api.Controllers;

[ApiController]
[Route("api/feedback")]
[Authorize]
public class FeedbackController(AppDbContext db, IHttpClientFactory httpClientFactory, IConfiguration config) : ControllerBase
{
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    [HttpGet("test/{attemptId:guid}")]
    public async Task<IActionResult> GetTestFeedback(Guid attemptId)
    {
        var attempt = await db.TestAttempts
            .Include(a => a.MockTest).ThenInclude(t => t.MockTestQuestions).ThenInclude(mq => mq.Question)
            .Include(a => a.QuestionMetrics)
            .FirstOrDefaultAsync(a => a.Id == attemptId && a.UserId == UserId);

        if (attempt is null) return NotFound();

        var questions = attempt.MockTest.MockTestQuestions.OrderBy(mq => mq.Order).Select(mq => mq.Question).ToList();
        var total = questions.Count;
        var maxScore = total * 4;
        var pct = maxScore > 0 ? Math.Round((double)attempt.Score / maxScore * 100, 1) : 0;

        var chapterStats = questions
            .GroupBy(q => q.Chapter)
            .Select(g =>
            {
                var c = g.Count(q => attempt.Answers.TryGetValue(q.Id, out var a) && a == q.CorrectOption);
                var acc = Math.Round((double)c / g.Count() * 100);
                return new { chapter = g.Key, correct = c, total = g.Count(), accuracy = acc };
            }).ToList();

        var weakChapters = chapterStats.Where(c => c.accuracy < 50).Select(c => c.chapter).ToList();
        var strongChapters = chapterStats.Where(c => c.accuracy >= 70).Select(c => c.chapter).ToList();

        // Per-question detail for richer AI context
        var questionDetails = questions.Select((q, idx) =>
        {
            var metric = attempt.QuestionMetrics.FirstOrDefault(m => m.QuestionId == q.Id);
            attempt.Answers.TryGetValue(q.Id, out var givenAns);
            var isCorrect = givenAns == q.CorrectOption;
            var wasSkipped = !attempt.Answers.ContainsKey(q.Id);
            return new
            {
                num = idx + 1,
                chapter = q.Chapter,
                subject = q.Subject.ToString(),
                correct = isCorrect,
                skipped = wasSkipped,
                timeSecs = metric?.TimeSpentSeconds ?? 0,
            };
        }).ToList();

        var avgTimeCorrect = questionDetails.Where(q => q.correct).Select(q => q.timeSecs).DefaultIfEmpty(0).Average();
        var avgTimeWrong = questionDetails.Where(q => !q.correct && !q.skipped).Select(q => q.timeSecs).DefaultIfEmpty(0).Average();
        var slowWrongQuestions = questionDetails.Where(q => !q.correct && !q.skipped && q.timeSecs > 120)
            .OrderByDescending(q => q.timeSecs).Take(3).ToList();
        var quickWrongQuestions = questionDetails.Where(q => !q.correct && !q.skipped && q.timeSecs < 30)
            .Take(3).ToList();

        // Previous attempt for comparison
        var previousAttempt = await db.TestAttempts
            .Where(a => a.UserId == UserId && a.Id != attemptId && a.SubmittedAt < attempt.SubmittedAt)
            .OrderByDescending(a => a.SubmittedAt)
            .Select(a => new { a.Id, a.Score, a.CorrectCount, a.IncorrectCount, a.SubmittedAt })
            .FirstOrDefaultAsync();

        double? prevPct = null;
        if (previousAttempt != null)
        {
            var prevMax = previousAttempt.Score; // we need total questions for prev attempt
            // Recalculate prev percentage properly
            var prevAttemptFull = await db.TestAttempts
                .Include(a => a.MockTest).ThenInclude(t => t.MockTestQuestions)
                .FirstAsync(a => a.Id == previousAttempt.Id);
            var prevMax2 = prevAttemptFull.MockTest.MockTestQuestions.Count * 4;
            prevPct = prevMax2 > 0 ? Math.Round((double)previousAttempt.Score / prevMax2 * 100, 1) : 0;
        }

        var subjectStats = questions
            .GroupBy(q => q.Subject)
            .Select(g =>
            {
                var c = g.Count(q => attempt.Answers.TryGetValue(q.Id, out var a) && a == q.CorrectOption);
                var acc = Math.Round((double)c / g.Count() * 100);
                return new { subject = g.Key.ToString(), correct = c, total = g.Count(), accuracy = acc };
            }).ToList();

        // Build AI prompt
        var prompt = $@"You are an expert NEET coach. A student just completed a mock test. Give deep, personalized, actionable feedback like a real mentor would.

Test Results:
- Score: {attempt.Score}/{maxScore} ({pct}%){(prevPct.HasValue ? $"\n- Previous test: {prevPct:F1}% (trend: {(pct > prevPct.Value ? "+" : "")}{pct - prevPct.Value:F1}%)" : "")}
- Correct: {attempt.CorrectCount}, Incorrect: {attempt.IncorrectCount}, Skipped: {attempt.SkippedCount}
- Avg time on correct answers: {Math.Round(avgTimeCorrect)}s | Avg time on wrong answers: {Math.Round(avgTimeWrong)}s
- Questions answered slowly but still wrong (time wasted): {(slowWrongQuestions.Any() ? string.Join(", ", slowWrongQuestions.Select(q => $"Q{q.num} {q.chapter} ({q.timeSecs}s)")) : "None")}
- Questions answered too quickly and wrong (guessing): {(quickWrongQuestions.Any() ? string.Join(", ", quickWrongQuestions.Select(q => $"Q{q.num} {q.chapter} ({q.timeSecs}s)")) : "None")}
- Subject breakdown: {string.Join("; ", subjectStats.Select(s => $"{s.subject}: {s.accuracy}% ({s.correct}/{s.total})" ))}
- Weak chapters (below 50%): {(weakChapters.Any() ? string.Join(", ", weakChapters) : "None")}
- Strong chapters (above 70%): {(strongChapters.Any() ? string.Join(", ", strongChapters) : "None")}
- Full chapter breakdown: {string.Join("; ", chapterStats.Select(c => $"{c.chapter}: {c.accuracy}% ({c.correct}/{c.total})" ))}

Respond in this EXACT JSON format (no markdown, no extra text):
{{
  ""summary"": ""3-4 sentence personalized performance summary mentioning specific chapters and trend"",
  ""motivationalNote"": ""1 sentence motivational message tailored to their score level"",
  ""timeManagementInsight"": ""1-2 sentences about their time usage pattern and what it reveals"",
  ""strengths"": [""specific strength with chapter name"", ""specific strength 2""],
  ""weaknesses"": [""specific weakness with chapter name"", ""specific weakness 2""],
  ""recommendations"": [
    {{""priority"": 1, ""topic"": ""topic name"", ""action"": ""very specific action e.g. solve 20 PYQs on Newton's Laws"", ""estimatedTime"": ""e.g. 2 hours"", ""why"": ""1 sentence why this is priority 1""}},
    {{""priority"": 2, ""topic"": ""topic name"", ""action"": ""specific action"", ""estimatedTime"": ""e.g. 1 hour"", ""why"": ""1 sentence""}},
    {{""priority"": 3, ""topic"": ""topic name"", ""action"": ""specific action"", ""estimatedTime"": ""e.g. 1 hour"", ""why"": ""1 sentence""}}
  ],
  ""studySchedule"": [
    {{""day"": ""Day 1"", ""focus"": ""chapter name"", ""task"": ""specific task"", ""duration"": ""e.g. 2 hrs""}},
    {{""day"": ""Day 2"", ""focus"": ""chapter name"", ""task"": ""specific task"", ""duration"": ""e.g. 1.5 hrs""}},
    {{""day"": ""Day 3"", ""focus"": ""chapter name"", ""task"": ""specific task"", ""duration"": ""e.g. 2 hrs""}}
  ],
  ""weakPointDetails"": [
    {{""chapter"": ""chapter name"", ""subject"": ""Physics/Chemistry/Biology"", ""confidenceScore"": 30, ""rootCause"": ""specific reason why student is struggling"", ""commonMistake"": ""the typical error pattern for this chapter"", ""steps"": [""step 1"", ""step 2"", ""step 3"", ""step 4""], ""resources"": ""e.g. NCERT Chapter 4, HC Verma Ch 5"", ""estimatedTime"": ""e.g. 3 hours""}}
  ],
  ""nextTestSuggestion"": ""specific recommendation for next test with reasoning""
}}";

        string summary = $"You scored {pct}% on this test. Keep practicing to improve!";
        string motivationalNote = pct >= 70 ? "Great work — keep this momentum going!" : pct >= 40 ? "You're on the right track — focused revision will make a big difference." : "Every expert was once a beginner — stay consistent and you'll improve rapidly.";
        string timeManagementInsight = avgTimeWrong > avgTimeCorrect * 1.5 ? "You're spending too long on questions you get wrong — consider moving on faster when unsure." : "Your time distribution looks reasonable.";
        List<string> strengths = strongChapters.Take(2).ToList();
        List<string> weaknesses = weakChapters.Take(2).ToList();
        var recommendations = weakChapters.Take(3).Select((c, i) => new
        {
            priority = i + 1,
            topic = c,
            action = $"Revise {c} concepts and solve 10 practice questions",
            estimatedTime = "2 hours",
            why = $"{c} had below 50% accuracy in this test"
        }).Cast<object>().ToList();
        var studySchedule = weakChapters.Take(3).Select((c, i) => (object)new
        {
            day = $"Day {i + 1}",
            focus = c,
            task = $"Re-read NCERT on {c}, solve 15 PYQs",
            duration = "2 hrs"
        }).ToList();
        var weakPointDetails = weakChapters.Take(4).Select(c =>
        {
            var stat = chapterStats.First(x => x.chapter == c);
            return (object)new
            {
                chapter = c,
                subject = questions.FirstOrDefault(q => q.Chapter == c)?.Subject.ToString() ?? "",
                confidenceScore = (int)stat.accuracy,
                rootCause = $"Only {stat.accuracy}% accuracy — likely gaps in core concepts of {c}.",
                commonMistake = $"Students often confuse similar concepts in {c} under exam pressure.",
                steps = new[] {
                    $"Re-read NCERT section on {c} thoroughly",
                    $"Solve 15–20 previous year NEET questions on {c}",
                    "Identify and note down recurring mistake patterns",
                    "Attempt a focused mini-test on this chapter"
                },
                resources = "NCERT Textbook, Previous Year Papers",
                estimatedTime = "3 hours"
            };
        }).ToList();
        string nextTestSuggestion = weakChapters.Any()
            ? $"Take a focused test on {weakChapters.First()} to consolidate your revision"
            : "Take a full subject test to maintain your performance";

        try
        {
            var aiBaseUrl = config["AiService:BaseUrl"] ?? "http://localhost:8001";
            var client = httpClientFactory.CreateClient("ai");
            var jwt = Request.Headers.Authorization.ToString().Replace("Bearer ", "");
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", jwt);

            var payload = JsonSerializer.Serialize(new { message = prompt });
            var aiResponse = await client.PostAsync($"{aiBaseUrl}/feedback",
                new StringContent(payload, Encoding.UTF8, "application/json"));

            if (aiResponse.IsSuccessStatusCode)
            {
                var aiJson = await aiResponse.Content.ReadAsStringAsync();
                var aiResult = JsonSerializer.Deserialize<JsonElement>(aiJson);
                var feedbackText = aiResult.GetProperty("feedback").GetString() ?? "";

                // Try to parse structured JSON from AI response
                var jsonStart = feedbackText.IndexOf('{');
                var jsonEnd = feedbackText.LastIndexOf('}');
                if (jsonStart >= 0 && jsonEnd > jsonStart)
                {
                    var jsonStr = feedbackText[jsonStart..(jsonEnd + 1)];
                    var parsed = JsonSerializer.Deserialize<JsonElement>(jsonStr);
                    if (parsed.TryGetProperty("summary", out var s)) summary = s.GetString() ?? summary;
                    if (parsed.TryGetProperty("strengths", out var str))
                        strengths = str.EnumerateArray().Select(x => x.GetString() ?? "").Where(x => x.Length > 0).ToList();
                    if (parsed.TryGetProperty("weaknesses", out var wk))
                        weaknesses = wk.EnumerateArray().Select(x => x.GetString() ?? "").Where(x => x.Length > 0).ToList();
                    if (parsed.TryGetProperty("nextTestSuggestion", out var nts))
                        nextTestSuggestion = nts.GetString() ?? nextTestSuggestion;
                    if (parsed.TryGetProperty("motivationalNote", out var mn)) motivationalNote = mn.GetString() ?? motivationalNote;
                    if (parsed.TryGetProperty("timeManagementInsight", out var tmi)) timeManagementInsight = tmi.GetString() ?? timeManagementInsight;
                    if (parsed.TryGetProperty("recommendations", out var recs))
                        recommendations = recs.EnumerateArray().Select(r => (object)new
                        {
                            priority = r.TryGetProperty("priority", out var p) ? p.GetInt32() : 1,
                            topic = r.TryGetProperty("topic", out var t) ? t.GetString() ?? "" : "",
                            action = r.TryGetProperty("action", out var a) ? a.GetString() ?? "" : "",
                            estimatedTime = r.TryGetProperty("estimatedTime", out var e) ? e.GetString() ?? "" : "",
                            why = r.TryGetProperty("why", out var w2) ? w2.GetString() ?? "" : "",
                        }).ToList();
                    if (parsed.TryGetProperty("studySchedule", out var ss))
                        studySchedule = ss.EnumerateArray().Select(d => (object)new
                        {
                            day = d.TryGetProperty("day", out var dy) ? dy.GetString() ?? "" : "",
                            focus = d.TryGetProperty("focus", out var f) ? f.GetString() ?? "" : "",
                            task = d.TryGetProperty("task", out var tk) ? tk.GetString() ?? "" : "",
                            duration = d.TryGetProperty("duration", out var dur) ? dur.GetString() ?? "" : "",
                        }).ToList();
                    if (parsed.TryGetProperty("weakPointDetails", out var wpd))
                        weakPointDetails = wpd.EnumerateArray().Select(w => (object)new
                        {
                            chapter = w.TryGetProperty("chapter", out var ch) ? ch.GetString() ?? "" : "",
                            subject = w.TryGetProperty("subject", out var sub) ? sub.GetString() ?? "" : "",
                            confidenceScore = w.TryGetProperty("confidenceScore", out var cs) ? cs.GetInt32() : 0,
                            rootCause = w.TryGetProperty("rootCause", out var rc) ? rc.GetString() ?? "" : "",
                            commonMistake = w.TryGetProperty("commonMistake", out var cm) ? cm.GetString() ?? "" : "",
                            steps = w.TryGetProperty("steps", out var st)
                                ? st.EnumerateArray().Select(x => x.GetString() ?? "").Where(x => x.Length > 0).ToArray()
                                : Array.Empty<string>(),
                            resources = w.TryGetProperty("resources", out var res) ? res.GetString() ?? "" : "",
                            estimatedTime = w.TryGetProperty("estimatedTime", out var et) ? et.GetString() ?? "" : "",
                        }).ToList();
                }
            }
        }
        catch { /* fallback to deterministic values */ }

        return Ok(new
        {
            attemptId,
            score = attempt.Score,
            maxScore,
            percentage = pct,
            previousPercentage = prevPct,
            trendVsLast = prevPct.HasValue ? Math.Round(pct - prevPct.Value, 1) : (double?)null,
            correctCount = attempt.CorrectCount,
            incorrectCount = attempt.IncorrectCount,
            skippedCount = attempt.SkippedCount,
            weakChapters,
            strongChapters,
            chapterBreakdown = chapterStats,
            subjectBreakdown = subjectStats,
            summary,
            motivationalNote,
            timeManagementInsight,
            strengths,
            weaknesses,
            recommendations,
            studySchedule,
            weakPointDetails,
            nextTestSuggestion,
        });
    }
}
