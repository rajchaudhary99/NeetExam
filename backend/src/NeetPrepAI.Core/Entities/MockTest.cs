namespace NeetPrepAI.Core.Entities;

public class MockTest
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public int DurationMinutes { get; set; }
    public string TestType { get; set; } = "Custom";  // ChapterWise, SubjectWise, FullSyllabus, WeakTopic, IncorrectQuestions, AiatsPrep, Custom
    public string? Difficulty { get; set; }
    public List<MockTestQuestion> MockTestQuestions { get; set; } = [];
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class MockTestQuestion
{
    public Guid MockTestId { get; set; }
    public MockTest MockTest { get; set; } = null!;
    public Guid QuestionId { get; set; }
    public Question Question { get; set; } = null!;
    public int Order { get; set; }
}

public class TestAttempt
{
    public Guid Id { get; set; }
    public Guid MockTestId { get; set; }
    public MockTest MockTest { get; set; } = null!;
    public string UserId { get; set; } = string.Empty;
    public ApplicationUser User { get; set; } = null!;
    public Dictionary<Guid, int> Answers { get; set; } = [];       // questionId -> optionIndex (-1 = cleared)
    public List<Guid> MarkedForReview { get; set; } = [];           // questionIds marked for review
    public int Score { get; set; }                                  // raw marks (positive - negative)
    public int CorrectCount { get; set; }
    public int IncorrectCount { get; set; }
    public int SkippedCount { get; set; }
    public DateTime StartedAt { get; set; }
    public DateTime SubmittedAt { get; set; }
    public List<AttemptQuestionMetric> QuestionMetrics { get; set; } = [];
}

// Per-question timing and interaction data
public class AttemptQuestionMetric
{
    public Guid Id { get; set; }
    public Guid AttemptId { get; set; }
    public TestAttempt Attempt { get; set; } = null!;
    public Guid QuestionId { get; set; }
    public Question Question { get; set; } = null!;
    public int TimeSpentSeconds { get; set; }
    public bool WasMarkedForReview { get; set; }
    public bool WasAnswered { get; set; }
    public bool WasCorrect { get; set; }
    public int? GivenAnswer { get; set; }   // null = skipped
}
