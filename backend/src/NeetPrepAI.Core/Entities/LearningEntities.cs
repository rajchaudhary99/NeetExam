using NeetPrepAI.Core.Enums;

namespace NeetPrepAI.Core.Entities;

public class MistakeEntry
{
    public Guid Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public ApplicationUser User { get; set; } = null!;
    public Guid QuestionId { get; set; }
    public Question Question { get; set; } = null!;
    public Guid TestAttemptId { get; set; }
    public int GivenAnswer { get; set; }   // what student answered
    public string Category { get; set; } = "Conceptual"; // Conceptual|Formula|Calculation|Interpretation|TimeManagement
    public string? PersonalNote { get; set; }
    public bool IsResolved { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class PracticeSession
{
    public Guid Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public ApplicationUser User { get; set; } = null!;
    public Subject Subject { get; set; }
    public string? Chapter { get; set; }
    public string Mode { get; set; } = "Learning"; // Learning|Practice|Timed|Revision|Random
    public int TotalQuestions { get; set; }
    public int CorrectAnswers { get; set; }
    public int DurationSeconds { get; set; }
    public List<Guid> QuestionIds { get; set; } = [];
    public Dictionary<Guid, int> Answers { get; set; } = [];
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class LearningProgress
{
    public Guid Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public ApplicationUser User { get; set; } = null!;
    public Subject Subject { get; set; }
    public string Chapter { get; set; } = string.Empty;
    public bool IsCompleted { get; set; } = false;
    public bool IsBookmarked { get; set; } = false;
    public int QuestionsAttempted { get; set; } = 0;
    public int QuestionsCorrect { get; set; } = 0;
    public DateTime LastStudiedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    // Spaced repetition (SM-2)
    public DateTime? NextReviewAt { get; set; }
    public int ReviewIntervalDays { get; set; } = 1;
    public double EasinessFactor { get; set; } = 2.5;
    public int RepetitionCount { get; set; } = 0;
    // Extra
    public int ConfidenceRating { get; set; } = 0; // 1-5, 0 = not rated
    public string? Note { get; set; }
}
