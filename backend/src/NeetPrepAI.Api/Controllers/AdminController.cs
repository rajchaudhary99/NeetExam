using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NeetPrepAI.Core.DTOs;
using NeetPrepAI.Core.Entities;
using NeetPrepAI.Infrastructure.Data;

namespace NeetPrepAI.Api.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = "Admin")]
public class AdminController(UserManager<ApplicationUser> userManager, AppDbContext db) : ControllerBase
{
    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        var users = await userManager.GetUsersInRoleAsync("Student");
        var userIds = users.Select(u => u.Id).ToList();
        var attemptCounts = await db.TestAttempts
            .Where(a => userIds.Contains(a.UserId))
            .GroupBy(a => a.UserId)
            .Select(g => new { UserId = g.Key, Count = g.Count(), LastAt = g.Max(a => a.SubmittedAt) })
            .ToListAsync();
        var result = users.OrderByDescending(u => u.CreatedAt).Select(u =>
        {
            var stats = attemptCounts.FirstOrDefault(a => a.UserId == u.Id);
            return new { id = u.Id, name = u.Name, email = u.Email, createdAt = u.CreatedAt, testsTaken = stats?.Count ?? 0, lastActive = stats?.LastAt };
        });
        return Ok(result);
    }

    [HttpGet("attempts")]
    public async Task<IActionResult> GetAllAttempts()
    {
        var attempts = await db.TestAttempts
            .Include(a => a.MockTest).ThenInclude(t => t.MockTestQuestions)
            .Include(a => a.User)
            .OrderByDescending(a => a.SubmittedAt)
            .ToListAsync();

        var result = attempts.Select(a =>
        {
            var totalQuestions = a.MockTest.MockTestQuestions.Count;
            var maxScore = totalQuestions * 4;
            var pct = maxScore > 0 ? Math.Round((double)a.Score / maxScore * 100, 1) : 0;
            return new
            {
                attemptId      = a.Id,
                testTitle      = a.MockTest.Title,
                studentName    = a.User?.Name ?? "Unknown",
                studentEmail   = a.User?.Email ?? "",
                score          = a.Score,
                maxScore,
                percentage     = pct,
                correctCount   = a.CorrectCount,
                incorrectCount = a.IncorrectCount,
                skippedCount   = a.SkippedCount,
                totalQuestions,
                submittedAt    = a.SubmittedAt,
            };
        });
        return Ok(result);
    }

    [HttpDelete("users/{id}")]
    public async Task<IActionResult> DeleteUser(string id)
    {
        var user = await userManager.FindByIdAsync(id);
        if (user is null) return NotFound();
        await userManager.DeleteAsync(user);
        return NoContent();
    }

    [HttpGet("attempts/{attemptId:guid}/result")]
    public async Task<ActionResult<TestResultDto>> GetAttemptResult(Guid attemptId)
    {
        var attempt = await db.TestAttempts
            .Include(a => a.MockTest).ThenInclude(t => t.MockTestQuestions).ThenInclude(mq => mq.Question)
            .Include(a => a.QuestionMetrics)
            .FirstOrDefaultAsync(a => a.Id == attemptId);

        if (attempt is null) return NotFound();

        var test = attempt.MockTest;
        var questions = test.MockTestQuestions.OrderBy(mq => mq.Order).Select(mq => mq.Question).ToList();
        var total = questions.Count;
        var maxScore = total * 4;
        var pct = maxScore > 0 ? Math.Round((double)attempt.Score / maxScore * 100, 1) : 0;
        var durationSeconds = (int)(attempt.SubmittedAt - attempt.StartedAt).TotalSeconds;
        var avgTime = attempt.QuestionMetrics.Count > 0
            ? Math.Round(attempt.QuestionMetrics.Average(m => m.TimeSpentSeconds), 1) : 0;

        var subjectBreakdown = questions.GroupBy(q => q.Subject).Select(g =>
        {
            var c = g.Count(q => attempt.Answers.TryGetValue(q.Id, out var a) && a == q.CorrectOption);
            var w = g.Count(q => attempt.Answers.TryGetValue(q.Id, out var a) && a != q.CorrectOption);
            var s = g.Count(q => !attempt.Answers.ContainsKey(q.Id));
            return new SubjectBreakdownDto(g.Key.ToString(), g.Count(), c, w, s,
                g.Count() > 0 ? Math.Round((double)c / g.Count() * 100, 1) : 0, (c * 4) - w);
        }).ToList();

        var chapterBreakdown = questions.GroupBy(q => new { q.Chapter, q.Subject }).Select(g =>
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
            attempt.Answers.TryGetValue(q.Id, out var given);
            var wasAnswered = attempt.Answers.ContainsKey(q.Id);
            var isCorrect = wasAnswered && given == q.CorrectOption;
            var metric = attempt.QuestionMetrics.FirstOrDefault(m => m.QuestionId == q.Id);
            return new QuestionReviewDto(
                q.Id, i + 1, q.Subject.ToString(), q.Chapter, q.Text, q.Options,
                q.CorrectOption, q.CorrectOptions, q.QuestionType,
                wasAnswered ? given : null, null, isCorrect, !wasAnswered,
                attempt.MarkedForReview.Contains(q.Id), metric?.TimeSpentSeconds ?? 0,
                q.Explanation, !wasAnswered ? "Skipped" : isCorrect ? "Correct" : "Conceptual");
        }).ToList();

        return Ok(new TestResultDto(
            attempt.Id, test.Id, test.Title, total,
            attempt.CorrectCount, attempt.IncorrectCount, attempt.SkippedCount,
            attempt.Score, maxScore, pct, durationSeconds, avgTime,
            subjectBreakdown, chapterBreakdown, questionReviews, [],
            attempt.StartedAt, attempt.SubmittedAt));
    }
}
