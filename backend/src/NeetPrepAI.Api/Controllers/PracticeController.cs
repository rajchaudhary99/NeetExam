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
[Route("api/practice")]
[Authorize]
public class PracticeController(AppDbContext db, IS3Service s3, IHttpClientFactory httpClientFactory, IConfiguration config) : ControllerBase
{
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    [HttpPost("generate")]
    public async Task<IActionResult> Generate(PracticeGenerateRequest req)
    {
        var aiBaseUrl = config["AiService:BaseUrl"] ?? "http://localhost:8001";
        var client = httpClientFactory.CreateClient();
        var jwt = Request.Headers.Authorization.ToString().Replace("Bearer ", "");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", jwt);

        var payload = JsonSerializer.Serialize(new
        {
            subject = (int)req.Subject,
            chapter = req.Chapter,
            count = Math.Min(req.Count, 20),
            difficulty = req.Difficulty ?? "Mixed",
        });

        var aiResponse = await client.PostAsync($"{aiBaseUrl}/generate-questions",
            new StringContent(payload, Encoding.UTF8, "application/json"));

        if (!aiResponse.IsSuccessStatusCode)
            return StatusCode(502, "AI service failed.");

        var aiJson = await aiResponse.Content.ReadAsStringAsync();
        var aiResult = JsonSerializer.Deserialize<AiGenerateResponse>(aiJson, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

        if (aiResult?.Questions is null || aiResult.Questions.Count == 0)
            return BadRequest("AI returned no questions.");

        var questions = aiResult.Questions.Select(q => new Question
        {
            Subject = req.Subject,
            Chapter = q.Chapter ?? req.Chapter ?? req.Subject.ToString(),
            Text = q.Text,
            Options = q.Options,
            CorrectOption = q.CorrectOption,
            CorrectOptions = q.CorrectOptions ?? [],
            QuestionType = (q.CorrectOptions != null && q.CorrectOptions.Count > 1) ? "MCQ" : "SCQ",
            Explanation = q.Explanation,
        }).ToList();

        db.Questions.AddRange(questions);
        await db.SaveChangesAsync();

        var result = new List<object>();
        foreach (var q in questions)
        {
            string? imageUrl = q.ImageKey is not null ? await s3.GetPresignedUrlAsync(q.ImageKey) : null;
            result.Add(new QuestionDto(q.Id, q.Subject, q.Chapter, q.Text, q.Options, q.CorrectOption, q.CorrectOptions, q.QuestionType, q.Explanation, imageUrl));
        }
        return Ok(new { questions = result });
    }

    [HttpPost("submit")]
    public async Task<IActionResult> Submit(PracticeSubmitRequest req)
    {
        var session = new PracticeSession
        {
            UserId = UserId,
            Subject = req.Subject,
            Chapter = req.Chapter,
            Mode = req.Mode,
            TotalQuestions = req.TotalQuestions,
            CorrectAnswers = req.CorrectAnswers,
            DurationSeconds = req.DurationSeconds,
            QuestionIds = req.QuestionIds,
            Answers = req.Answers,
        };
        db.PracticeSessions.Add(session);

        // Update learning progress
        var progress = await db.LearningProgresses
            .FirstOrDefaultAsync(l => l.UserId == UserId && l.Subject == req.Subject && l.Chapter == (req.Chapter ?? ""));

        if (progress is null)
        {
            progress = new LearningProgress { UserId = UserId, Subject = req.Subject, Chapter = req.Chapter ?? "" };
            db.LearningProgresses.Add(progress);
        }
        progress.QuestionsAttempted += req.TotalQuestions;
        progress.QuestionsCorrect += req.CorrectAnswers;
        progress.LastStudiedAt = DateTime.UtcNow;
        progress.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();
        return Ok(new { session.Id, session.CorrectAnswers, session.TotalQuestions });
    }

    [HttpGet("history")]
    public async Task<IActionResult> History()
    {
        var sessions = await db.PracticeSessions
            .Where(s => s.UserId == UserId)
            .OrderByDescending(s => s.CreatedAt)
            .Take(50)
            .Select(s => new { s.Id, s.Subject, s.Chapter, s.Mode, s.TotalQuestions, s.CorrectAnswers, s.DurationSeconds, s.CreatedAt })
            .ToListAsync();
        return Ok(sessions);
    }

    private record AiGenerateResponse(List<AiQuestion> Questions);
    private record AiQuestion(string Text, List<string> Options, int CorrectOption, List<int>? CorrectOptions, string Explanation, string? Chapter);
}

public record PracticeGenerateRequest(Subject Subject, string? Chapter, int Count = 10, string? Difficulty = "Mixed");
public record PracticeSubmitRequest(
    Subject Subject, string? Chapter, string Mode,
    int TotalQuestions, int CorrectAnswers, int DurationSeconds,
    List<Guid> QuestionIds, Dictionary<Guid, int> Answers);
