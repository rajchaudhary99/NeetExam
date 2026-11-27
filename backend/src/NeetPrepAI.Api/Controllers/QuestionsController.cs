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
[Route("api/questions")]
[Authorize]
public class QuestionsController(AppDbContext db, IS3Service s3) : ControllerBase
{
    private static readonly string[] AllowedImageTypes = ["image/jpeg", "image/png", "image/webp"];
    private const long MaxImageBytes = 5 * 1024 * 1024;

    [HttpGet]
    public async Task<ActionResult<List<QuestionDto>>> List(
        [FromQuery] Subject? subject,
        [FromQuery] string? chapter)
    {
        var query = db.Questions.AsQueryable();
        if (subject.HasValue) query = query.Where(q => q.Subject == subject);
        if (!string.IsNullOrEmpty(chapter)) query = query.Where(q => q.Chapter == chapter);

        var questions = await query.ToListAsync();
        return Ok(await MapManyAsync(questions));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<QuestionDto>> Get(Guid id)
    {
        var q = await db.Questions.FindAsync(id);
        return q is null ? NotFound() : Ok(await MapAsync(q));
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<QuestionDto>> Create(CreateQuestionRequest req)
    {
        var question = new Question
        {
            Subject = req.Subject,
            Chapter = req.Chapter,
            Text = req.Text,
            Options = req.Options,
            CorrectOption = req.CorrectOption,
            Explanation = req.Explanation,
        };
        db.Questions.Add(question);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(Get), new { id = question.Id }, await MapAsync(question));
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<QuestionDto>> Update(Guid id, UpdateQuestionRequest req)
    {
        var q = await db.Questions.FindAsync(id);
        if (q is null) return NotFound();

        if (req.Chapter is not null) q.Chapter = req.Chapter;
        if (req.Text is not null) q.Text = req.Text;
        if (req.Options is not null) q.Options = req.Options;
        if (req.CorrectOption.HasValue) q.CorrectOption = req.CorrectOption.Value;
        if (req.Explanation is not null) q.Explanation = req.Explanation;

        await db.SaveChangesAsync();
        return Ok(await MapAsync(q));
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var q = await db.Questions.FindAsync(id);
        if (q is null) return NotFound();

        if (q.ImageKey is not null) await s3.DeleteAsync(q.ImageKey);
        db.Questions.Remove(q);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("{id:guid}/image")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<object>> UploadImage(Guid id, IFormFile file)
    {
        var q = await db.Questions.FindAsync(id);
        if (q is null) return NotFound();

        if (!AllowedImageTypes.Contains(file.ContentType))
            return BadRequest("Invalid file type. Allowed: JPEG, PNG, WebP.");
        if (file.Length > MaxImageBytes)
            return BadRequest("File exceeds 5 MB limit.");

        if (q.ImageKey is not null) await s3.DeleteAsync(q.ImageKey);

        var key = s3.GenerateKey($"questions/{q.Subject.ToString().ToLower()}/{q.Chapter}", file.FileName);
        using var stream = file.OpenReadStream();
        await s3.UploadAsync(stream, key, file.ContentType);

        q.ImageKey = key;
        await db.SaveChangesAsync();

        return Ok(new { imageUrl = await s3.GetPresignedUrlAsync(key) });
    }

    private async Task<QuestionDto> MapAsync(Question q)
    {
        string? imageUrl = q.ImageKey is not null ? await s3.GetPresignedUrlAsync(q.ImageKey) : null;
        return new QuestionDto(q.Id, q.Subject, q.Chapter, q.Text, q.Options, q.CorrectOption, q.CorrectOptions, q.QuestionType, q.Explanation, imageUrl);
    }

    private async Task<List<QuestionDto>> MapManyAsync(List<Question> questions)
    {
        var result = new List<QuestionDto>(questions.Count);
        foreach (var q in questions) result.Add(await MapAsync(q));
        return result;
    }
}
