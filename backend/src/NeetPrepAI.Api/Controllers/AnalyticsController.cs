using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NeetPrepAI.Core.DTOs;
using NeetPrepAI.Core.Entities;
using NeetPrepAI.Infrastructure.Data;

namespace NeetPrepAI.Api.Controllers;

[ApiController]
[Route("api/analytics")]
[Authorize]
public class AnalyticsController(AppDbContext db) : ControllerBase
{
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    [HttpGet("me")]
    public async Task<ActionResult<StudentAnalyticsDto>> GetMyAnalytics()
    {
        var attempts = await db.TestAttempts
            .Include(a => a.MockTest).ThenInclude(t => t.MockTestQuestions)
            .Include(a => a.QuestionMetrics).ThenInclude(m => m.Question)
            .Where(a => a.UserId == UserId)
            .OrderBy(a => a.SubmittedAt)
            .ToListAsync();

        if (attempts.Count == 0)
            return Ok(new StudentAnalyticsDto(0, 0, 0, 0, 0, [], [], [], []));

        // Score trend
        var trend = attempts.Select((a, i) =>
        {
            var max = a.MockTest.MockTestQuestions.Count * 4;
            var pct = max > 0 ? Math.Round((double)a.Score / max * 100, 1) : 0;
            return new AttemptTrendDto(i + 1, $"#{i + 1}", a.Score, max, pct, a.SubmittedAt);
        }).ToList();

        var trendVsLast = trend.Count >= 2
            ? Math.Round(trend[^1].Percentage - trend[^2].Percentage, 1) : 0;

        var bestAttempt = trend.MaxBy(t => t.Percentage)!;

        // Aggregate all question metrics across all attempts
        var allMetrics = attempts.SelectMany(a => a.QuestionMetrics).ToList();

        // Subject breakdown
        var subjectBreakdown = allMetrics
            .Where(m => m.Question is not null)
            .GroupBy(m => m.Question.Subject.ToString())
            .Select(g =>
            {
                var correct = g.Count(m => m.WasCorrect);
                var total = g.Count();
                var acc = total > 0 ? Math.Round((double)correct / total * 100, 1) : 0;
                return new SubjectAnalyticsDto(
                    g.Key, total, correct, acc,
                    acc >= 70 ? "Strong" : acc >= 40 ? "Average" : "Weak");
            }).ToList();

        // Chapter breakdown
        var chapterBreakdown = allMetrics
            .Where(m => m.Question is not null)
            .GroupBy(m => new { m.Question.Chapter, Subject = m.Question.Subject.ToString() })
            .Select(g =>
            {
                var correct = g.Count(m => m.WasCorrect);
                var total = g.Count();
                var acc = total > 0 ? Math.Round((double)correct / total * 100, 1) : 0;
                return new ChapterAnalyticsDto(
                    g.Key.Chapter, g.Key.Subject, total, correct, acc,
                    attempts.Count(a => a.QuestionMetrics.Any(m => m.Question?.Chapter == g.Key.Chapter)),
                    acc >= 70 ? "Strong" : acc >= 40 ? "Average" : "Weak");
            }).ToList();

        var weakChapters = chapterBreakdown
            .Where(c => c.Level == "Weak")
            .OrderBy(c => c.Accuracy)
            .Take(5)
            .ToList();

        var strongChapters = chapterBreakdown
            .Where(c => c.Level == "Strong")
            .OrderByDescending(c => c.Accuracy)
            .Take(5)
            .ToList();

        var totalQ = allMetrics.Count;
        var totalCorrect = allMetrics.Count(m => m.WasCorrect);
        var overallAcc = totalQ > 0 ? Math.Round((double)totalCorrect / totalQ * 100, 1) : 0;

        return Ok(new StudentAnalyticsDto(
            attempts.Count,
            overallAcc,
            (int)bestAttempt.Percentage,
            100,
            trendVsLast,
            subjectBreakdown,
            weakChapters,
            strongChapters,
            trend));
    }

    [HttpGet("revision-plan")]
    public async Task<ActionResult<RevisionPlanDto>> GetRevisionPlan()
    {
        var now = DateTime.UtcNow;
        var today = now.Date;

        var allMetrics = await db.AttemptQuestionMetrics
            .Include(m => m.Question)
            .Include(m => m.Attempt)
            .Where(m => m.Attempt.UserId == UserId && m.Question != null)
            .ToListAsync();

        var recentAttempts = await db.TestAttempts
            .Include(a => a.MockTest).ThenInclude(t => t.MockTestQuestions)
            .Where(a => a.UserId == UserId)
            .OrderByDescending(a => a.SubmittedAt)
            .Take(5)
            .ToListAsync();

        double rollingAcc = 0;
        if (recentAttempts.Count > 0)
        {
            var totalQ = recentAttempts.Sum(a => a.MockTest.MockTestQuestions.Count);
            var totalC = recentAttempts.Sum(a => a.CorrectCount);
            rollingAcc = totalQ > 0 ? Math.Round((double)totalC / totalQ * 100, 1) : 0;
        }
        var adaptiveDifficulty = rollingAcc >= 70 ? "Hard" : rollingAcc >= 45 ? "Medium" : "Easy";

        // All attempt dates for streak + heatmap
        var allAttemptDates = await db.TestAttempts
            .Where(a => a.UserId == UserId)
            .Select(a => a.SubmittedAt)
            .ToListAsync();

        var attemptDates = allAttemptDates.Select(d => d.Date).Distinct().OrderByDescending(d => d).ToList();

        // Overall streak
        int streak = 0;
        var checkDate = today;
        foreach (var d in attemptDates)
        {
            if (d == checkDate || d == checkDate.AddDays(-1))
            { streak++; checkDate = d.AddDays(-1); }
            else break;
        }

        // Heatmap: last 84 days
        var heatmapStart = today.AddDays(-83);
        var heatmapCounts = allAttemptDates
            .Where(d => d.Date >= heatmapStart)
            .GroupBy(d => d.Date)
            .ToDictionary(g => g.Key, g => g.Count());
        var heatmap = Enumerable.Range(0, 84)
            .Select(i => heatmapStart.AddDays(i))
            .Select(d => new HeatmapDayDto(d.ToString("yyyy-MM-dd"), heatmapCounts.GetValueOrDefault(d, 0)))
            .ToList();

        // Weekly goal: 10 chapters/week, count distinct chapters practiced this week
        var weekStart = today.AddDays(-(int)today.DayOfWeek);
        var weeklyCompleted = allMetrics
            .Where(m => m.Attempt.SubmittedAt.Date >= weekStart)
            .Select(m => m.Question.Chapter)
            .Distinct()
            .Count();
        const int weeklyGoal = 10;

        // Per-subject streaks
        var subjectStreaks = new List<SubjectStreakDto>();
        foreach (var (subjectEnum, subjectName) in new[] { (NeetPrepAI.Core.Enums.Subject.Physics, "Physics"), (NeetPrepAI.Core.Enums.Subject.Chemistry, "Chemistry"), (NeetPrepAI.Core.Enums.Subject.Biology, "Biology") })
        {
            var subjectAttemptIds = allMetrics
                .Where(m => m.Question.Subject == subjectEnum)
                .Select(m => m.AttemptId)
                .Distinct()
                .ToHashSet();
            var subjectDates = allAttemptDates
                .Where(d => subjectAttemptIds.Contains(
                    allMetrics.First(m => m.Attempt.SubmittedAt.Date == d.Date && m.Question.Subject == subjectEnum)?.AttemptId ?? Guid.Empty))
                .Select(d => d.Date).Distinct().OrderByDescending(d => d).ToList();

            // Simpler: get dates where this subject was practiced
            var sDates = allMetrics
                .Where(m => m.Question.Subject == subjectEnum)
                .Select(m => m.Attempt.SubmittedAt.Date)
                .Distinct()
                .OrderByDescending(d => d)
                .ToList();
            int sStreak = 0;
            var sCheck = today;
            foreach (var d in sDates)
            {
                if (d == sCheck || d == sCheck.AddDays(-1)) { sStreak++; sCheck = d.AddDays(-1); }
                else break;
            }
            subjectStreaks.Add(new SubjectStreakDto(subjectName, sStreak));
        }

        // Chapter stats
        var chapterStats = allMetrics
            .GroupBy(m => new { m.Question.Chapter, Subject = m.Question.Subject.ToString() })
            .Select(g =>
            {
                var correct = g.Count(m => m.WasCorrect);
                var total = g.Count();
                var acc = total > 0 ? Math.Round((double)correct / total * 100, 1) : 0;
                var lastStudied = g.Max(m => m.Attempt.SubmittedAt);
                return new { g.Key.Chapter, g.Key.Subject, Accuracy = acc, Total = total, LastStudied = lastStudied };
            }).ToList();

        var progressRecords = await db.LearningProgresses
            .Where(p => p.UserId == UserId)
            .ToListAsync();

        var tasks = new List<RevisionTaskDto>();
        foreach (var cs in chapterStats)
        {
            var subjectEnum = Enum.TryParse<NeetPrepAI.Core.Enums.Subject>(cs.Subject, out var s) ? s : NeetPrepAI.Core.Enums.Subject.Biology;
            var prog = progressRecords.FirstOrDefault(p => p.Chapter == cs.Chapter && p.Subject == subjectEnum);

            if (prog == null)
            {
                prog = new LearningProgress
                {
                    UserId = UserId,
                    Subject = subjectEnum,
                    Chapter = cs.Chapter,
                    LastStudiedAt = cs.LastStudied,
                    NextReviewAt = cs.LastStudied.AddDays(Sm2InitialInterval(cs.Accuracy)),
                    ReviewIntervalDays = Sm2InitialInterval(cs.Accuracy),
                    EasinessFactor = 2.5,
                    RepetitionCount = 0,
                };
                db.LearningProgresses.Add(prog);
            }
            else if (cs.LastStudied > prog.LastStudiedAt)
            {
                prog.LastStudiedAt = cs.LastStudied;
                prog.ReviewIntervalDays = Sm2InitialInterval(cs.Accuracy);
                prog.NextReviewAt = cs.LastStudied.AddDays(prog.ReviewIntervalDays);
                prog.UpdatedAt = now;
            }

            var isDueToday = prog.NextReviewAt == null || prog.NextReviewAt.Value.Date <= today;
            var isOverdue = prog.NextReviewAt != null && prog.NextReviewAt.Value.Date < today;
            var priority = cs.Accuracy < 40 ? "High" : cs.Accuracy < 70 ? "Medium" : "Low";
            var reason = isOverdue ? $"Overdue by {(today - prog.NextReviewAt!.Value.Date).Days}d"
                : isDueToday ? "Due today"
                : $"Due in {(prog.NextReviewAt!.Value.Date - today).Days}d";
            var level = cs.Accuracy >= 70 ? "Strong" : cs.Accuracy >= 40 ? "Average" : "Weak";

            tasks.Add(new RevisionTaskDto(
                cs.Chapter, cs.Subject, cs.Accuracy, level, priority, reason,
                prog.NextReviewAt, prog.ReviewIntervalDays,
                cs.Accuracy < 40 ? 15 : cs.Accuracy < 70 ? 10 : 5,
                adaptiveDifficulty,
                prog.ConfidenceRating,
                prog.Note));
        }

        await db.SaveChangesAsync();

        var todayTasks = tasks
            .Where(t => t.NextReviewAt == null || t.NextReviewAt.Value.Date <= today)
            .OrderBy(t => t.Priority == "High" ? 0 : t.Priority == "Medium" ? 1 : 2)
            .ThenBy(t => t.Accuracy)
            .ToList();

        var upcomingTasks = tasks
            .Where(t => t.NextReviewAt != null && t.NextReviewAt.Value.Date > today)
            .OrderBy(t => t.NextReviewAt)
            .Take(10)
            .ToList();

        var mastered = tasks
            .Where(t => t.Level == "Strong" && t.NextReviewAt != null && t.NextReviewAt.Value.Date > today)
            .OrderByDescending(t => t.Accuracy)
            .Take(10)
            .ToList();

        return Ok(new RevisionPlanDto(
            streak, todayTasks.Count,
            todayTasks.Count(t => t.Reason.StartsWith("Overdue")),
            adaptiveDifficulty, rollingAcc,
            todayTasks, upcomingTasks, mastered,
            weeklyGoal, weeklyCompleted, heatmap, subjectStreaks));
    }

    [HttpPost("revision-plan/review")]
    public async Task<IActionResult> MarkReviewed([FromBody] MarkReviewedRequest req)
    {
        var now = DateTime.UtcNow;
        var subjectEnum = (NeetPrepAI.Core.Enums.Subject)req.Subject;

        var prog = await db.LearningProgresses
            .FirstOrDefaultAsync(p => p.UserId == UserId && p.Subject == subjectEnum && p.Chapter == req.Chapter);

        if (prog == null)
            return NotFound();

        // SM-2 algorithm
        // q = confidence rating mapped to 0-5 scale (1->1, 2->2, 3->3, 4->4, 5->5)
        var q = req.ConfidenceRating; // 1-5
        if (q < 3)
        {
            // Failed — reset repetitions
            prog.RepetitionCount = 0;
            prog.ReviewIntervalDays = 1;
        }
        else
        {
            prog.RepetitionCount++;
            prog.ReviewIntervalDays = prog.RepetitionCount switch
            {
                1 => 1,
                2 => 6,
                _ => (int)Math.Round(prog.ReviewIntervalDays * prog.EasinessFactor)
            };
        }

        // Update easiness factor
        prog.EasinessFactor = Math.Max(1.3, prog.EasinessFactor + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
        prog.NextReviewAt = now.AddDays(prog.ReviewIntervalDays);
        prog.LastStudiedAt = now;
        prog.ConfidenceRating = req.ConfidenceRating;
        if (req.Note != null) prog.Note = req.Note;
        prog.UpdatedAt = now;

        await db.SaveChangesAsync();
        return Ok(new { nextReviewAt = prog.NextReviewAt, intervalDays = prog.ReviewIntervalDays });
    }

    private static int Sm2InitialInterval(double accuracy) =>
        accuracy >= 80 ? 14 : accuracy >= 70 ? 7 : accuracy >= 50 ? 3 : 1;
}
