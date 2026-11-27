using NeetPrepAI.Core.Enums;

namespace NeetPrepAI.Core.DTOs;

public record MockTestDto(Guid Id, string Title, int DurationMinutes, List<QuestionDto> Questions, DateTime CreatedAt, string TestType = "Custom", string? Difficulty = null);

public record TestAttemptDto(
    Guid Id,
    Guid TestId,
    string UserId,
    Dictionary<Guid, int> Answers,
    int Score,
    int TotalQuestions,
    int CorrectCount,
    int IncorrectCount,
    int SkippedCount,
    DateTime StartedAt,
    DateTime SubmittedAt);

public record SubmitTestRequest(
    Dictionary<Guid, int> Answers,              // SCQ: questionId -> optionIndex
    Dictionary<Guid, List<int>>? McqAnswers,    // MCQ: questionId -> selected indices
    List<Guid> MarkedForReview,
    Dictionary<Guid, int> QuestionTimings,
    DateTime StartedAt);

public enum TestType
{
    ChapterWise,
    SubjectWise,
    FullSyllabus,
    WeakTopic,
    IncorrectQuestions,
    AiatsPrep,
    Custom,
}

public record GenerateTestRequest(
    int Subject,
    string? Chapter,
    int QuestionCount,
    int DurationMinutes,
    string? Difficulty = "Mixed",
    string TestType = "Custom",
    List<Guid>? IncorrectQuestionIds = null);

// Rich result returned immediately after submit
public record TestResultDto(
    Guid AttemptId,
    Guid TestId,
    string TestTitle,
    int TotalQuestions,
    int CorrectCount,
    int IncorrectCount,
    int SkippedCount,
    int RawScore,           // with negative marking: +4 correct, -1 wrong
    int MaxScore,           // TotalQuestions * 4
    double Percentage,
    int DurationSeconds,
    double AvgTimePerQuestion,
    List<SubjectBreakdownDto> SubjectBreakdown,
    List<ChapterBreakdownDto> ChapterBreakdown,
    List<QuestionReviewDto> QuestionReviews,
    List<TimeOutlierDto> SlowQuestions,
    DateTime StartedAt,
    DateTime SubmittedAt);

public record SubjectBreakdownDto(
    string Subject,
    int Total,
    int Correct,
    int Incorrect,
    int Skipped,
    double Accuracy,
    int Score);

public record ChapterBreakdownDto(
    string Chapter,
    string Subject,
    int Total,
    int Correct,
    int Incorrect,
    int Skipped,
    double Accuracy,
    string Status);   // Strong / Average / Weak

public record QuestionReviewDto(
    Guid QuestionId,
    int QuestionNumber,
    string Subject,
    string Chapter,
    string Text,
    List<string> Options,
    int CorrectOption,
    List<int> CorrectOptions,
    string QuestionType,
    int? GivenAnswer,
    List<int>? GivenAnswers,
    bool IsCorrect,
    bool WasSkipped,
    bool WasMarkedForReview,
    int TimeSpentSeconds,
    string? Explanation,
    string MistakeCategory);

public record TimeOutlierDto(
    Guid QuestionId,
    int QuestionNumber,
    string Chapter,
    int TimeSpentSeconds,
    bool IsCorrect);

// Analytics DTOs
public record StudentAnalyticsDto(
    int TotalAttempts,
    double OverallAccuracy,
    int BestScore,
    int BestScoreMax,
    double TrendVsLast,
    List<SubjectAnalyticsDto> SubjectBreakdown,
    List<ChapterAnalyticsDto> WeakChapters,
    List<ChapterAnalyticsDto> StrongChapters,
    List<AttemptTrendDto> ScoreTrend);

public record SubjectAnalyticsDto(
    string Subject,
    int TotalQuestions,
    int CorrectCount,
    double Accuracy,
    string Level);   // Strong / Average / Weak

public record ChapterAnalyticsDto(
    string Chapter,
    string Subject,
    int TotalQuestions,
    int CorrectCount,
    double Accuracy,
    int AttemptCount,
    string Level);

public record AttemptTrendDto(
    int Index,
    string Label,
    int RawScore,
    int MaxScore,
    double Percentage,
    DateTime SubmittedAt);

// Revision Plan DTOs
public record RevisionTaskDto(
    string Chapter,
    string Subject,
    double Accuracy,
    string Level,
    string Priority,
    string Reason,
    DateTime? NextReviewAt,
    int ReviewIntervalDays,
    int SuggestedQuestions,
    string SuggestedDifficulty,
    int ConfidenceRating,
    string? Note);

public record RevisionPlanDto(
    int StudyStreakDays,
    int TodayTaskCount,
    int OverdueTasks,
    string AdaptiveDifficulty,
    double RollingAccuracy,
    List<RevisionTaskDto> TodayTasks,
    List<RevisionTaskDto> UpcomingTasks,
    List<RevisionTaskDto> MasteredChapters,
    int WeeklyGoal,
    int WeeklyCompleted,
    List<HeatmapDayDto> StudyHeatmap,
    List<SubjectStreakDto> SubjectStreaks);

public record HeatmapDayDto(string Date, int Count);

public record SubjectStreakDto(string Subject, int StreakDays);

public record MarkReviewedRequest(
    string Chapter,
    int Subject,
    int ConfidenceRating, // 1-5
    string? Note);

public record UploadPaperResultDto(string TestCode, int QuestionCount, List<QuestionDto> Questions);
public record PaperMockRequest(int? Subject, int DurationMinutes = 180);
