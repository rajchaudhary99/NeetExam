using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NeetPrepAI.Core.Entities;
using NeetPrepAI.Core.Enums;
using NeetPrepAI.Infrastructure.Data;

namespace NeetPrepAI.Api.Controllers;

[ApiController]
[Route("api/learning")]
[Authorize]
public class LearningController(AppDbContext db) : ControllerBase
{
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    // NEET syllabus structure
    private static readonly Dictionary<Subject, List<string>> Syllabus = new()
    {
        [Subject.Physics] = ["Physical World", "Kinematics", "Laws of Motion", "Work Energy Power",
            "Motion of System of Particles", "Gravitation", "Properties of Bulk Matter",
            "Thermodynamics", "Behaviour of Perfect Gas", "Oscillations", "Waves",
            "Electrostatics", "Current Electricity", "Magnetic Effects of Current",
            "Electromagnetic Induction", "Electromagnetic Waves", "Optics",
            "Dual Nature of Matter", "Atoms and Nuclei", "Electronic Devices"],
        [Subject.Chemistry] = ["Basic Concepts", "Structure of Atom", "Classification of Elements",
            "Chemical Bonding", "States of Matter", "Thermodynamics", "Equilibrium",
            "Redox Reactions", "Hydrogen", "s-Block Elements", "p-Block Elements",
            "Organic Chemistry Basics", "Hydrocarbons", "Environmental Chemistry",
            "Solid State", "Solutions", "Electrochemistry", "Chemical Kinetics",
            "Surface Chemistry", "d and f Block Elements", "Coordination Compounds",
            "Haloalkanes", "Alcohols Phenols Ethers", "Aldehydes Ketones",
            "Carboxylic Acids", "Amines", "Biomolecules", "Polymers", "Chemistry in Everyday Life"],
        [Subject.Biology] = ["The Living World", "Biological Classification", "Plant Kingdom",
            "Animal Kingdom", "Morphology of Flowering Plants", "Anatomy of Flowering Plants",
            "Structural Organisation in Animals", "Cell Biology", "Cell Cycle",
            "Biomolecules", "Transport in Plants", "Mineral Nutrition",
            "Photosynthesis", "Respiration in Plants", "Plant Growth",
            "Digestion and Absorption", "Breathing and Exchange of Gases",
            "Body Fluids and Circulation", "Excretory Products", "Locomotion and Movement",
            "Neural Control", "Chemical Coordination", "Reproduction in Organisms",
            "Sexual Reproduction in Flowering Plants", "Human Reproduction",
            "Reproductive Health", "Principles of Inheritance", "Molecular Basis of Inheritance",
            "Evolution", "Human Health and Disease", "Microbes in Human Welfare",
            "Biotechnology Principles", "Biotechnology Applications",
            "Organisms and Populations", "Ecosystem", "Biodiversity", "Environmental Issues"],
    };

    [HttpGet("syllabus")]
    public async Task<IActionResult> GetSyllabus()
    {
        var progresses = await db.LearningProgresses
            .Where(l => l.UserId == UserId)
            .ToListAsync();

        var result = Syllabus.Select(kvp => new
        {
            subject = kvp.Key.ToString(),
            subjectId = (int)kvp.Key,
            chapters = kvp.Value.Select(chapter =>
            {
                var p = progresses.FirstOrDefault(x => x.Subject == kvp.Key && x.Chapter == chapter);
                return new
                {
                    name = chapter,
                    isCompleted = p?.IsCompleted ?? false,
                    isBookmarked = p?.IsBookmarked ?? false,
                    questionsAttempted = p?.QuestionsAttempted ?? 0,
                    questionsCorrect = p?.QuestionsCorrect ?? 0,
                    accuracy = p is { QuestionsAttempted: > 0 }
                        ? Math.Round((double)p.QuestionsCorrect / p.QuestionsAttempted * 100, 1) : 0,
                    lastStudiedAt = p?.LastStudiedAt,
                };
            }).ToList()
        }).ToList();

        return Ok(result);
    }

    [HttpPatch("chapter")]
    public async Task<IActionResult> UpdateChapter(UpdateChapterRequest req)
    {
        var progress = await db.LearningProgresses
            .FirstOrDefaultAsync(l => l.UserId == UserId && l.Subject == req.Subject && l.Chapter == req.Chapter);

        if (progress is null)
        {
            progress = new LearningProgress { UserId = UserId, Subject = req.Subject, Chapter = req.Chapter };
            db.LearningProgresses.Add(progress);
        }

        if (req.IsCompleted.HasValue) progress.IsCompleted = req.IsCompleted.Value;
        if (req.IsBookmarked.HasValue) progress.IsBookmarked = req.IsBookmarked.Value;
        progress.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();
        return Ok(new { progress.IsCompleted, progress.IsBookmarked });
    }
}

public record UpdateChapterRequest(Subject Subject, string Chapter, bool? IsCompleted, bool? IsBookmarked);
