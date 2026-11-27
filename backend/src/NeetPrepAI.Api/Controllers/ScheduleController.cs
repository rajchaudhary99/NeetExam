using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NeetPrepAI.Core.DTOs;
using NeetPrepAI.Infrastructure.Data;

namespace NeetPrepAI.Api.Controllers;

[ApiController]
[Route("api/schedule")]
[Authorize]
public class ScheduleController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<TestScheduleDto>>> GetAll()
    {
        var now = DateTime.UtcNow;
        var schedules = await db.TestSchedules
            .OrderBy(s => s.TestDate)
            .ToListAsync();

        return Ok(schedules.Select(s => new TestScheduleDto(
            s.Id,
            s.TestCode,
            s.TestType,
            s.TestDate,
            s.PhysicsTopics,
            s.ChemistryTopics,
            s.BotanyTopics,
            s.ZoologyTopics,
            s.IsFullSyllabus,
            s.TestDate < now,
            s.TestDate >= now,
            Math.Max(0, (int)(s.TestDate - now).TotalDays)
        )));
    }

    [HttpGet("upcoming")]
    public async Task<ActionResult<List<TestScheduleDto>>> GetUpcoming()
    {
        var now = DateTime.UtcNow;
        var schedules = await db.TestSchedules
            .Where(s => s.TestDate >= now)
            .OrderBy(s => s.TestDate)
            .Take(5)
            .ToListAsync();

        return Ok(schedules.Select(s => new TestScheduleDto(
            s.Id, s.TestCode, s.TestType, s.TestDate,
            s.PhysicsTopics, s.ChemistryTopics, s.BotanyTopics, s.ZoologyTopics,
            s.IsFullSyllabus,
            false, true,
            Math.Max(0, (int)(s.TestDate - now).TotalDays)
        )));
    }
}
