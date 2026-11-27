namespace NeetPrepAI.Core.Entities;

public class TestSchedule
{
    public Guid Id { get; set; }
    public string TestCode { get; set; } = string.Empty;   // UT-1, AIATS-1, FST-1 etc.
    public string TestType { get; set; } = string.Empty;   // UT, PT, CT, AIATS, FST
    public DateTime TestDate { get; set; }
    public string PhysicsTopics { get; set; } = string.Empty;
    public string ChemistryTopics { get; set; } = string.Empty;
    public string BotanyTopics { get; set; } = string.Empty;
    public string ZoologyTopics { get; set; } = string.Empty;
    public bool IsFullSyllabus { get; set; }
}
