namespace NeetPrepAI.Core.DTOs;

public record TestScheduleDto(
    Guid Id,
    string TestCode,
    string TestType,
    DateTime TestDate,
    string PhysicsTopics,
    string ChemistryTopics,
    string BotanyTopics,
    string ZoologyTopics,
    bool IsFullSyllabus,
    bool IsPast,
    bool IsUpcoming,
    int DaysUntil
);
