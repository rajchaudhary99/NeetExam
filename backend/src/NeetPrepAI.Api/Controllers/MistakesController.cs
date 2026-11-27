using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NeetPrepAI.Core.Entities;
using NeetPrepAI.Core.Interfaces;
using NeetPrepAI.Infrastructure.Data;

namespace NeetPrepAI.Api.Controllers;

[ApiController]
[Route("api/mistakes")]
[Authorize]
public class MistakesController(AppDbContext db, IS3Service s3) : ControllerBase
{
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] bool? resolved)
    {
        var query = db.MistakeEntries
            .Include(m => m.Question)
            .Where(m => m.UserId == UserId);

        if (resolved.HasValue)
            query = query.Where(m => m.IsResolved == resolved.Value);

        var mistakes = await query.OrderByDescending(m => m.CreatedAt).ToListAsync();

        var result = new List<object>();
        foreach (var m in mistakes)
        {
            string? imageUrl = m.Question.ImageKey is not null ? await s3.GetPresignedUrlAsync(m.Question.ImageKey) : null;
            result.Add(new
            {
                m.Id, m.QuestionId, m.GivenAnswer, m.Category, m.PersonalNote,
                m.IsResolved, m.CreatedAt, m.TestAttemptId,
                question = new
                {
                    m.Question.Id, m.Question.Subject, m.Question.Chapter,
                    m.Question.Text, m.Question.Options, m.Question.CorrectOption,
                    m.Question.Explanation, imageUrl,
                }
            });
        }
        return Ok(result);
    }

    [HttpPatch("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, UpdateMistakeRequest req)
    {
        var m = await db.MistakeEntries.FirstOrDefaultAsync(m => m.Id == id && m.UserId == UserId);
        if (m is null) return NotFound();

        if (req.Category is not null) m.Category = req.Category;
        if (req.PersonalNote is not null) m.PersonalNote = req.PersonalNote;
        if (req.IsResolved.HasValue) m.IsResolved = req.IsResolved.Value;

        await db.SaveChangesAsync();
        return Ok(new { m.Id, m.Category, m.PersonalNote, m.IsResolved });
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var m = await db.MistakeEntries.FirstOrDefaultAsync(m => m.Id == id && m.UserId == UserId);
        if (m is null) return NotFound();
        db.MistakeEntries.Remove(m);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

public record UpdateMistakeRequest(string? Category, string? PersonalNote, bool? IsResolved);
